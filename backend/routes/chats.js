const express = require("express");
const Chat = require("../../models/Chat");
const Message = require("../../models/Message");
const User = require("../../models/User");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { objectId, pagination, requireString, optionalString, validationError, dateValue, plainObject, enumValue } = require("../middleware/validation");
const { areFriends, canInteract, friendshipBetween, isBlocked } = require("../services/privacy");
const { createNotification } = require("../services/notifications");
const { filterReadBy, readableReceiptUsers, visiblePresenceForTargets } = require("../services/chat-privacy");
const { removeUserFromChatRoom, sendChatMessage } = require("../services/chat-messages");
const { markMessagesRead } = require("../services/read-receipts");

const router = express.Router();
const CHAT_REACTION_EMOJIS = new Set(["\u{1F600}","\u{1F606}","\u{1F605}","\u{1F602}","\u{1F923}","\u{1F60A}","\u{1F642}","\u{1F607}","\u{1F610}","\u{1F618}","\u{1F61A}","\u{1F60B}","\u{1F609}","\u{1F61D}","\u{1F61B}","\u{1F911}","\u{1F917}","\u{1F60E}","\u{1F614}","\u{1F61F}","\u{1F641}","\u{2639}\u{FE0F}","\u{1F61E}","\u{1F623}","\u{1F616}","\u{1F629}","\u{1F62B}","\u{1F62E}","\u{1F626}","\u{1F627}","\u{1F62F}","\u{1F632}","\u{1F635}","\u{1F633}","\u{1F631}","\u{1F628}","\u{1F62A}","\u{1F634}","\u{1F644}","\u{1F914}","\u{1F928}","\u{1F62C}","\u{1F910}","\u{1F922}","\u{1F927}","\u{1F47F}","\u{1F4A9}","\u{1F47B}","\u{1F480}","\u{2620}\u{FE0F}","\u{1F47D}","\u{1F47E}","\u{1F916}","\u{1F383}","\u{1F640}","\u{1F63F}","\u{1F63E}","\u{1F64C}","\u{1F44F}","\u{1F64F}","\u{1F91D}","\u{1F44D}","\u{270C}\u{FE0F}","\u{1F918}","\u{1F44C}","\u{1F449}","\u{1F448}","\u{261D}\u{FE0F}","\u{1F447}","\u{1F44B}","\u{1F595}","\u{270D}\u{FE0F}","\u{1F4F1}","\u{1F485}","\u{1F48D}","\u{1F484}","\u{1F48B}","\u{1F444}","\u{1F445}","\u{2764}\u{FE0F}","\u{1F9E1}","\u{1F49B}","\u{1F49A}","\u{1F499}","\u{1F49C}","\u{1F90E}","\u{1F5A4}","\u{1F90D}","\u{1F494}","\u{1F495}","\u{1F49E}","\u{1F493}","\u{1F497}","\u{1F496}","\u{1F498}","\u{1F49D}"]);

function participant(chat, userId) {
  return chat.participants.some((id) => String(id._id || id) === String(userId));
}

function messagePayload(message, pin = null, readableIds = null) {
  return { id: message._id, chat: message.chat, clientId: message.clientId, sender: message.sender, body: message.deletedAt ? "This message was deleted." : message.body, emotion: message.emotion, attachment: message.deletedAt ? null : message.attachment, replyTo: message.replyTo, forwardedFrom: message.forwardedFrom, editedAt: message.editedAt, deletedAt: message.deletedAt, reactions: message.reactions || [], deliveredAt: message.deliveredAt, readBy: filterReadBy(message.readBy, readableIds), createdAt: message.createdAt, pinned: Boolean(pin), pinnedAt: pin?.pinnedAt || null };
}

async function pinnedMessagesPayload(chat, readableIds = null) {
  const refs = Array.isArray(chat?.pinnedMessages) ? chat.pinnedMessages : [];
  if (!refs.length) return [];
  if (!readableIds) readableIds = await readableReceiptUsers(chat.participants);
  const ids = refs.map((ref) => ref.message);
  const rows = await Message.find({ _id: { $in: ids }, chat: chat._id, deletedAt: null }).sort({ createdAt: -1 }).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } }).lean();
  const byId = new Map(rows.map((row) => [String(row._id), row]));
  return refs.map((ref) => {
    const message = byId.get(String(ref.message));
    if (!message) return null;
    return { message: messagePayload(message, ref, readableIds), pinnedAt: ref.pinnedAt, pinnedBy: ref.pinnedBy };
  }).filter(Boolean).sort((a, b) => new Date(b.pinnedAt || 0) - new Date(a.pinnedAt || 0));
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function conversationCursor(value) {
  try {
    const parsed = JSON.parse(Buffer.from(String(value || ""), "base64url").toString("utf8"));
    if (!parsed || typeof parsed !== "object" || !parsed.updatedAt || !parsed.id) throw new Error("invalid");
    return { lastMessageAt: parsed.lastMessageAt ? dateValue(parsed.lastMessageAt, "Cursor") : null, updatedAt: dateValue(parsed.updatedAt, "Cursor"), id: objectId(parsed.id, "Cursor") };
  } catch {
    throw validationError("Cursor is invalid.");
  }
}

function activeMute(settings, now = new Date()) {
  if (!settings?.muted) return false;
  return !settings.mutedUntil || new Date(settings.mutedUntil) > now;
}

function settingsPayload(settings) {
  const muted = activeMute(settings);
  return {
    pinned: Boolean(settings?.pinned),
    archived: Boolean(settings?.archived),
    muted,
    mutedUntil: muted ? settings?.mutedUntil || null : null,
    muteLabel: muted ? settings?.muteLabel || "always" : null
  };
}

async function relationshipPayload(viewer, target) {
  if (!target) return null;
  const friendship = await friendshipBetween(viewer._id, target._id);
  const blockedByMe = isBlocked(viewer, target._id);
  const blockedByThem = isBlocked(target, viewer._id);
  const status = friendship?.status === "accepted"
    ? "friends"
    : friendship?.status === "pending"
      ? String(friendship.requestedBy) === String(viewer._id) ? "pending-sent" : "pending-received"
      : "none";
  const requestAllowed = status === "none" && !blockedByMe && !blockedByThem && target.privacy?.whoCanSendFriendRequests !== "no-one" && (target.privacy?.whoCanSendFriendRequests !== "friends-of-friends" || await areFriends(viewer._id, target._id));
  return { status, blockedByMe, blockedByThem, requestAllowed };
}

async function privateInteractionAllowed(chat, user) {
  if (chat.group) return true;
  const otherId = chat.participants.find((id) => String(id._id || id) !== String(user._id));
  if (!otherId) return false;
  const [actor, other] = await Promise.all([
    User.findById(user._id).select("blockedUsers").lean(),
    User.findById(otherId).select("blockedUsers").lean()
  ]);
  return Boolean(actor && other) && !isBlocked(actor, otherId) && !isBlocked(other, user._id);
}

function chatAccessError(res, code = "INTERACTION_NOT_ALLOWED") {
  return res.status(403).json({ error: { code, message: "This interaction is no longer available." } });
}

async function hasOtherSocket(io, room, userId) {
  if (!io) return false;
  const sockets = await io.in(room).fetchSockets();
  return sockets.some((socket) => String(socket.data?.user?._id || socket.data?.user?.id) !== String(userId));
}

async function emitConversationUpdate(io, chat, message) {
  if (!io || !chat?.participants?.length || !message) return;
  const readableIds = await readableReceiptUsers(chat.participants);
  const safeMessage = { ...message, readBy: filterReadBy(message.readBy, readableIds) };
  const participantIds = chat.participants.map((userId) => userId?._id || userId);
  const unreadRows = await Message.aggregate([
    { $match: { chat: chat._id, deletedAt: null } },
    { $project: {
      sender: 1,
      unreadFor: {
        $setDifference: [
          participantIds,
          { $map: { input: { $ifNull: ["$readBy", []] }, as: "receipt", in: "$$receipt.user" } }
        ]
      }
    } },
    { $unwind: "$unreadFor" },
    { $match: { $expr: { $ne: ["$sender", "$unreadFor"] } } },
    { $group: { _id: "$unreadFor", count: { $sum: 1 } } }
  ]);
  const unreadByUser = new Map(unreadRows.map((row) => [String(row._id), row.count]));
  const updates = participantIds.map((userId) => ({ userId: String(userId), unreadCount: unreadByUser.get(String(userId)) || 0 }));
  for (const update of updates) {
    io.to("user:" + update.userId).emit("conversation:updated", {
      chat: chat._id,
      chatId: chat._id,
      message: safeMessage,
      lastMessage: safeMessage,
      lastMessageAt: safeMessage.createdAt,
      unreadCount: update.unreadCount
    });
  }
}

async function latestMessagesByChat(chatIds) {
  if (!chatIds.length) return new Map();
  const latest = await Message.aggregate([
    { $match: { chat: { $in: chatIds } } },
    { $sort: { createdAt: -1, _id: -1 } },
    { $group: { _id: "$chat", message: { $first: "$$ROOT" } } }
  ]);
  const ids = latest.map((row) => row.message?._id).filter(Boolean);
  const populated = await Message.find({ _id: { $in: ids } }).populate("sender", "name avatarUrl").lean();
  const byId = new Map(populated.map((message) => [String(message._id), message]));
  return new Map(latest.map((row) => [String(row._id), byId.get(String(row.message._id))]).filter(([, message]) => message));
}

async function unreadCountsByChat(chatIds, userId) {
  if (!chatIds.length) return new Map();
  const rows = await Message.aggregate([
    { $match: { chat: { $in: chatIds }, deletedAt: null, sender: { $ne: userId }, "readBy.user": { $ne: userId } } },
    { $group: { _id: "$chat", count: { $sum: 1 } } }
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
}

router.use(requireDatabase, authenticate);

router.get("/", async (req, res) => {
  const { limit, cursor } = pagination(req.query);
  const query = { participants: req.auth.user._id };
  if (cursor) {
    const parsed = conversationCursor(cursor);
    if (parsed.lastMessageAt) {
      query.$or = [
        { lastMessageAt: { $lt: parsed.lastMessageAt } },
        { lastMessageAt: parsed.lastMessageAt, updatedAt: { $lt: parsed.updatedAt } },
        { lastMessageAt: parsed.lastMessageAt, updatedAt: parsed.updatedAt, _id: { $lt: parsed.id } },
        { lastMessageAt: null }
      ];
    } else {
      query.$or = [{ lastMessageAt: null, updatedAt: { $lt: parsed.updatedAt } }, { lastMessageAt: null, updatedAt: parsed.updatedAt, _id: { $lt: parsed.id } }];
    }
  }
  const rows = await Chat.find(query).sort({ lastMessageAt: -1, updatedAt: -1, _id: -1 }).limit(limit + 1).populate("participants", "name avatarUrl status lastSeenAt privacy blockedUsers").lean();
  const hasMore = rows.length > limit;
  const chats = rows.slice(0, limit);
  const chatIds = chats.map((chat) => chat._id);
  const [lastMessages, unreadCounts, readableIds] = await Promise.all([
    latestMessagesByChat(chatIds),
    unreadCountsByChat(chatIds, req.auth.user._id),
    readableReceiptUsers(chats.flatMap((chat) => chat.participants || []))
  ]);
  const directIds = [...new Set(chats.filter((chat) => !chat.group).flatMap((chat) => chat.participants.filter((person) => String(person._id) !== String(req.auth.user._id)).map((person) => String(person._id))))];
  const directUsers = directIds.length ? await User.find({ _id: { $in: directIds } }).select("privacy blockedUsers").lean() : [];
  const directById = new Map(directUsers.map((user) => [String(user._id), user]));
  const presenceTargets = [...new Map(chats.flatMap((chat) => chat.participants || []).filter((person) => String(person._id) !== String(req.auth.user._id)).map((person) => [String(person._id), person])).values()];
  const presenceValues = await visiblePresenceForTargets(req.app.get("io"), req.auth.user, presenceTargets);
  const presenceById = new Map(presenceTargets.map((person, index) => [String(person._id), presenceValues[index]]));
  await Promise.all(chats.map(async (chat) => {
    const lastMessage = lastMessages.get(String(chat._id));
    const unreadCount = unreadCounts.get(String(chat._id)) || 0;
    chat.lastMessage = lastMessage ? messagePayload(lastMessage, null, readableIds) : null;
    chat.unreadCount = unreadCount;
    const ownSettings = chat.settings?.find((row) => String(row.user) === String(req.auth.user._id));
    chat.mySettings = settingsPayload(ownSettings);
    const other = chat.group ? null : directById.get(String(chat.participants.find((person) => String(person._id) !== String(req.auth.user._id))?._id));
    chat.relationship = chat.group ? null : await relationshipPayload(req.auth.user, other);
    chat.participants = await Promise.all(chat.participants.map(async (person) => ({
      _id: person._id,
      name: person.name,
      avatarUrl: person.avatarUrl,
      status: person.status,
      presence: presenceById.get(String(person._id)) || { online: false, lastSeenAt: null }
    })));
    delete chat.settings;
  }));
  const last = chats[chats.length - 1];
  res.json({ data: { chats, nextCursor: hasMore && last ? Buffer.from(JSON.stringify({ lastMessageAt: last.lastMessageAt?.toISOString() || null, updatedAt: last.updatedAt.toISOString(), id: String(last._id) })).toString("base64url") : null } });
});

router.post("/", async (req, res) => {
  const body = plainObject(req.body || {}, "Chat request");
  const title = body.title === undefined ? null : optionalString(body.title, "Group title", { max: 120 });
  const ids = Array.isArray(body.participantIds) ? body.participantIds.map((id) => objectId(id, "Participant id")) : [];
  if (!ids.length) throw validationError("At least one other participant is required.");
  const unique = [...new Set([String(req.auth.user._id), ...ids.map(String)])];
  const users = await User.find({ _id: { $in: unique }, deletedAt: null });
  if (users.length !== unique.length) return res.status(404).json({ error: { code: "PARTICIPANT_NOT_FOUND", message: "A participant was not found." } });
  for (const user of users) if (String(user._id) !== String(req.auth.user._id) && !(await canInteract(req.auth.user, user, "whoCanSendMessages"))) return res.status(403).json({ error: { code: "MESSAGING_NOT_ALLOWED", message: "Messaging is not available with one of these people." } });
  const directKey = unique.length === 2 ? [...unique].sort().join(":") : null;
  let chat = directKey ? await Chat.findOne({ directKey }) : null;
  if (!chat && directKey) chat = await Chat.findOne({ participants: { $all: unique }, $expr: { $eq: [{ $size: "$participants" }, 2] } });
  if (!chat) {
    try {
      const chatData = { participants: unique, group: unique.length > 2, title: unique.length > 2 ? title : null };
      if (directKey) chatData.directKey = directKey;
      chat = await Chat.create(chatData);
    } catch (error) {
      if (error.code !== 11000 || !directKey) throw error;
      chat = await Chat.findOne({ directKey });
      if (!chat) throw error;
    }
  } else if (directKey && !chat.directKey) {
    chat.directKey = directKey;
    try { await chat.save(); } catch (error) { if (error.code !== 11000) throw error; }
  }
  await chat.populate("participants", "name avatarUrl status");
  res.status(201).json({ data: { chat } });
});

router.patch("/:id/settings", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  const body = plainObject(req.body || {}, "Conversation settings");
  const allowed = ["pinned", "archived", "muted"];
  const muteDurations = ["8h", "1w", "always"];
  const keys = Object.keys(body);
  if (!keys.length || keys.some((key) => key !== "muteDuration" && !allowed.includes(key))) throw validationError("Set one or more valid conversation settings.");
  if (body.muteDuration !== undefined && (!muteDurations.includes(body.muteDuration) || body.muted !== true)) throw validationError("Mute duration is invalid.");
  if (keys.some((key) => key !== "muteDuration" && typeof body[key] !== "boolean")) throw validationError("Conversation settings must be true or false.");
  let settings = chat.settings.find((row) => String(row.user) === String(req.auth.user._id));
  if (!settings) { chat.settings.push({ user: req.auth.user._id }); settings = chat.settings[chat.settings.length - 1]; }
  for (const key of allowed) if (body[key] !== undefined) settings[key] = body[key];
  if (body.muted === false) { settings.mutedUntil = null; settings.muteLabel = null; }
  if (body.muted === true) {
    const duration = body.muteDuration || settings.muteLabel || "always";
    settings.muteLabel = duration;
    settings.mutedUntil = duration === "8h" ? new Date(Date.now() + 8 * 60 * 60 * 1000) : duration === "1w" ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) : null;
  }
  await chat.save();
  res.json({ data: { chatId: chat._id, settings: settingsPayload(settings) } });
});

router.get("/:id/messages", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  const { limit, cursor } = pagination(req.query);
  const query = { chat: chat._id };
  if (cursor) query.createdAt = { $lt: dateValue(cursor, "Cursor") };
  if (req.query.search) query.body = { $regex: escapeRegExp(String(req.query.search).trim().slice(0, 80)), $options: "i" };
  const rows = await Message.find(query).sort({ createdAt: -1 }).limit(limit + 1).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } }).lean();
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  const readableIds = await readableReceiptUsers(chat.participants);
  const pinnedMessages = await pinnedMessagesPayload(chat, readableIds);
  const pinsById = new Map(pinnedMessages.map((pin) => [String(pin.message.id), pin]));
  res.json({ data: { items: items.reverse().map((item) => messagePayload(item, pinsById.get(String(item._id)), readableIds)), pinnedMessages, nextCursor: hasMore ? rows[limit - 1].createdAt.toISOString() : null } });
});

router.post("/:id/messages", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  const result = await sendChatMessage({ chat, user: req.auth.user, input: req.body, io: req.app.get("io"), app: req.app });
  res.status(result.duplicate ? 200 : 201).json({ data: result.payload });
});

router.patch("/:id/messages/:messageId", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  const item = await Message.findOne({ _id: objectId(req.params.messageId, "Message id"), chat: req.params.id, sender: req.auth.user._id, deletedAt: null });
  if (!chat || !participant(chat, req.auth.user._id) || !item) return res.status(404).json({ error: { code: "MESSAGE_NOT_FOUND", message: "Message not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  if (item.createdAt < new Date(Date.now() - 15 * 60 * 1000)) return res.status(409).json({ error: { code: "MESSAGE_EDIT_EXPIRED", message: "Messages can only be edited for 15 minutes." } });
  item.body = requireString(req.body.body, "Message", { max: 4000 }); item.editedAt = new Date(); await item.save();
  const populated = await Message.findById(item._id).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } });
  const pin = (chat.pinnedMessages || []).find((ref) => String(ref.message) === String(item._id));
  const readableIds = await readableReceiptUsers(chat.participants);
  const payload = messagePayload(populated, pin, readableIds); req.app.get("io")?.to("chat:" + chat._id).emit("message:updated", payload); res.json({ data: payload });
});

router.delete("/:id/messages/:messageId", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  const item = await Message.findOne({ _id: objectId(req.params.messageId, "Message id"), chat: req.params.id, sender: req.auth.user._id, deletedAt: null });
  if (!chat || !participant(chat, req.auth.user._id) || !item) return res.status(404).json({ error: { code: "MESSAGE_NOT_FOUND", message: "Message not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  item.deletedAt = new Date(); item.attachment = undefined; item.body = "This message was deleted."; await item.save();
  const wasPinned = (chat.pinnedMessages || []).some((ref) => String(ref.message) === String(item._id));
  if (wasPinned) { chat.pinnedMessages = (chat.pinnedMessages || []).filter((ref) => String(ref.message) !== String(item._id)); await chat.save(); }
  const readableIds = await readableReceiptUsers(chat.participants);
  const payload = messagePayload(item, null, readableIds); req.app.get("io")?.to("chat:" + chat._id).emit("message:updated", payload);
  if (wasPinned) req.app.get("io")?.to("chat:" + chat._id).emit("message:pinned", { chat: chat._id, messageId: item._id, pinned: false, pinnedMessages: await pinnedMessagesPayload(chat, readableIds) });
  res.json({ data: payload });
});

router.post("/:id/messages/:messageId/pin", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  const messageId = objectId(req.params.messageId, "Message id");
  const item = await Message.findOne({ _id: messageId, chat: req.params.id, deletedAt: null });
  if (!chat || !participant(chat, req.auth.user._id) || !item) return res.status(404).json({ error: { code: "MESSAGE_NOT_FOUND", message: "Message not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  const pinnedAt = new Date();
  const updatedChat = await Chat.findOneAndUpdate(
    { _id: chat._id, participants: req.auth.user._id, pinnedMessages: { $not: { $elemMatch: { message: messageId } } } },
    { $push: { pinnedMessages: { message: messageId, pinnedBy: req.auth.user._id, pinnedAt } } },
    { new: true }
  );
  const storedChat = updatedChat || await Chat.findOne({ _id: chat._id, participants: req.auth.user._id });
  if (!storedChat) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  const pinnedMessages = await pinnedMessagesPayload(storedChat);
  const pinned = pinnedMessages.find((row) => String(row.message.id) === String(messageId));
  if (!pinned) return res.status(409).json({ error: { code: "PIN_FAILED", message: "The message could not be pinned." } });
  if (updatedChat) req.app.get("io")?.to("chat:" + chat._id).emit("message:pinned", { chat: chat._id, messageId, pinned: true, pinnedMessages });
  res.status(updatedChat ? 201 : 200).json({ data: { message: pinned.message, pinnedMessages } });
});

router.delete("/:id/messages/:messageId/pin", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  const messageId = objectId(req.params.messageId, "Message id");
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  const updatedChat = await Chat.findOneAndUpdate(
    { _id: chat._id, participants: req.auth.user._id, "pinnedMessages.message": messageId },
    { $pull: { pinnedMessages: { message: messageId } } },
    { new: true }
  );
  if (!updatedChat) return res.status(404).json({ error: { code: "PIN_NOT_FOUND", message: "This message is not pinned." } });
  const pinnedMessages = await pinnedMessagesPayload(updatedChat);
  req.app.get("io")?.to("chat:" + chat._id).emit("message:pinned", { chat: chat._id, messageId, pinned: false, pinnedMessages });
  res.json({ data: { messageId, pinnedMessages } });
});

router.post("/:id/messages/:messageId/reactions", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  const item = await Message.findOne({ _id: objectId(req.params.messageId, "Message id"), chat: req.params.id, deletedAt: null });
  if (!chat || !participant(chat, req.auth.user._id) || !item) return res.status(404).json({ error: { code: "MESSAGE_NOT_FOUND", message: "Message not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  const emoji = req.body.emoji === undefined ? null : String(req.body.emoji);
  const reaction = emoji === null ? enumValue(req.body.emotion, "Emotion", ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"]) : emoji;
  if (emoji !== null && !CHAT_REACTION_EMOJIS.has(emoji)) return res.status(400).json({ error: { code: "INVALID_REACTION", message: "Choose a supported emoji reaction." } });
  const current = item.reactions.findIndex((row) => String(row.user) === String(req.auth.user._id));
  const currentReaction = current >= 0 ? item.reactions[current] : null;
  const legacyEmoji = { Love: "\u{2764}\u{FE0F}", Gratitude: "\u{1F64F}", Apology: "\u{1F614}", Appreciation: "\u{1F44F}", Mindfulness: "\u{1F60C}", "Thank You": "\u{1F91F}" };
  const sameReaction = emoji === null ? currentReaction?.emotion === reaction : currentReaction?.emoji === emoji || (!currentReaction?.emoji && legacyEmoji[currentReaction?.emotion] === emoji);
  if (sameReaction) item.reactions.splice(current, 1);
  else if (current >= 0) { item.reactions[current].emotion = emoji === null ? reaction : null; item.reactions[current].emoji = emoji; }
  else item.reactions.push({ user: req.auth.user._id, emotion: emoji === null ? reaction : null, emoji });
  await item.save(); const readableIds = await readableReceiptUsers(chat.participants); const payload = messagePayload(item, null, readableIds); req.app.get("io")?.to("chat:" + chat._id).emit("message:updated", payload); res.json({ data: payload });
});

router.post("/:id/messages/:messageId/forward", async (req, res) => {
  const sourceChat = await Chat.findById(objectId(req.params.id, "Chat id"));
  const source = await Message.findOne({ _id: objectId(req.params.messageId, "Message id"), chat: req.params.id, deletedAt: null });
  const targetId = objectId(req.body.targetChatId, "Target chat id"); const targetChat = await Chat.findOne({ _id: targetId, participants: req.auth.user._id });
  if (!sourceChat || !participant(sourceChat, req.auth.user._id) || !source || !targetChat) return res.status(404).json({ error: { code: "MESSAGE_NOT_FOUND", message: "Message or conversation not found." } });
  if (!(await privateInteractionAllowed(sourceChat, req.auth.user)) || !(await privateInteractionAllowed(targetChat, req.auth.user))) return chatAccessError(res);
  const clientId = requireString(req.body.clientId || String(Date.now()), "Client id", { max: 100 });
  const attachment = source.attachment || undefined;
  const existing = await Message.findOne({ chat: targetChat._id, sender: req.auth.user._id, clientId }).populate("sender", "name avatarUrl");
  const readableIds = await readableReceiptUsers(targetChat.participants);
  if (existing) return res.json({ data: messagePayload(existing, null, readableIds) });
  const forwarded = await Message.create({ chat: targetChat._id, sender: req.auth.user._id, clientId, body: source.body, emotion: source.emotion, attachment, forwardedFrom: source._id });
  if (await hasOtherSocket(req.app.get("io"), "chat:" + targetChat._id, req.auth.user._id)) { forwarded.deliveredAt = new Date(); await forwarded.save(); }
  targetChat.lastMessageAt = forwarded.createdAt; await targetChat.save();
  const populated = await Message.findById(forwarded._id).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } }); const payload = messagePayload(populated, null, readableIds);
  const io = req.app.get("io");
  io?.to("chat:" + targetChat._id).emit("message:new", payload);
  await emitConversationUpdate(io, targetChat, payload);
  const recipients = await User.find({ _id: { $in: targetChat.participants, $ne: req.auth.user._id }, deletedAt: null });
  await Promise.allSettled(recipients.map(async (recipient) => {
    const settings = targetChat.settings.find((row) => String(row.user) === String(recipient._id));
    if (!activeMute(settings)) return createNotification({ app: req.app, user: recipient, actor: req.auth.user, kind: "message", entityId: targetChat._id, dedupeKey: "message:" + forwarded._id, title: "A message was forwarded", body: req.auth.user.name + " forwarded a message to your conversation." });
    return null;
  }));
  res.status(201).json({ data: payload });
});

router.post("/:id/read", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  if (req.body.messageIds !== undefined && (!Array.isArray(req.body.messageIds) || req.body.messageIds.length > 100)) throw validationError("Read receipt message ids are invalid.");
  const ids = Array.isArray(req.body.messageIds) ? req.body.messageIds.map((id) => objectId(id, "Message id")) : [];
  const updatedIds = await markMessagesRead({ chatId: chat._id, userId: req.auth.user._id, messageIds: [...new Set(ids.map(String))] });
  if (req.auth.user.privacy?.readReceipts !== false && updatedIds.length) req.app.get("io")?.to("chat:" + chat._id).emit("message:read", { chat: chat._id, userId: req.auth.user._id, messageIds: updatedIds });
  res.json({ data: { ok: true, messageIds: updatedIds } });
});

router.post("/:id/leave", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !chat.group || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "GROUP_NOT_FOUND", message: "Group conversation not found." } });
  if (chat.participants.length <= 2) return res.status(409).json({ error: { code: "GROUP_TOO_SMALL", message: "This group cannot be left until another member is added." } });
  chat.participants = chat.participants.filter((id) => String(id) !== String(req.auth.user._id));
  chat.settings = chat.settings.filter((row) => String(row.user) !== String(req.auth.user._id));
  await chat.save();
  const io = req.app.get("io");
  io?.to("chat:" + chat._id).emit("chat:member-left", { chat: chat._id, userId: req.auth.user._id });
  await removeUserFromChatRoom(io, chat._id, req.auth.user._id);
  res.json({ data: { chatId: chat._id, left: true } });
});

module.exports = router;
