const express = require("express");
const Chat = require("../../models/Chat");
const Message = require("../../models/Message");
const User = require("../../models/User");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { objectId, pagination, requireString, validationError, dateValue, plainObject, enumValue } = require("../middleware/validation");
const { areFriends, canInteract, friendshipBetween, isBlocked } = require("../services/privacy");
const { createNotification } = require("../services/notifications");
const { assertOwnedAttachment } = require("../services/image-storage");
const { filterReadBy, readableReceiptUsers, visiblePresence } = require("../services/chat-privacy");

const router = express.Router();
const EMOTION_KEYS = { love: "Love", gratitude: "Gratitude", apology: "Apology", appreciation: "Appreciation", mindfulness: "Mindfulness", thanks: "Thank You" };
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
  const updates = await Promise.all(chat.participants.map(async (userId) => ({
    userId: String(userId),
    unreadCount: await Message.countDocuments({ chat: chat._id, sender: { $ne: userId }, "readBy.user": { $ne: userId } })
  })));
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

router.use(requireDatabase, authenticate);

router.get("/", async (req, res) => {
  const chats = await Chat.find({ participants: req.auth.user._id }).sort({ lastMessageAt: -1, updatedAt: -1 }).populate("participants", "name avatarUrl status lastSeenAt privacy blockedUsers").lean();
  const directIds = [...new Set(chats.filter((chat) => !chat.group).flatMap((chat) => chat.participants.filter((person) => String(person._id) !== String(req.auth.user._id)).map((person) => String(person._id))))];
  const directUsers = directIds.length ? await User.find({ _id: { $in: directIds } }).select("privacy blockedUsers").lean() : [];
  const directById = new Map(directUsers.map((user) => [String(user._id), user]));
  await Promise.all(chats.map(async (chat) => {
    const [lastMessage, unreadCount] = await Promise.all([
      Message.findOne({ chat: chat._id }).sort({ createdAt: -1 }).populate("sender", "name avatarUrl").lean(),
      Message.countDocuments({ chat: chat._id, sender: { $ne: req.auth.user._id }, "readBy.user": { $ne: req.auth.user._id } })
    ]);
    const readableIds = await readableReceiptUsers(chat.participants);
    chat.lastMessage = lastMessage ? messagePayload(lastMessage, null, readableIds) : null;
    chat.unreadCount = unreadCount;
    const ownSettings = chat.settings?.find((row) => String(row.user) === String(req.auth.user._id));
    chat.mySettings = settingsPayload(ownSettings);
    const other = chat.group ? null : directById.get(String(chat.participants.find((person) => String(person._id) !== String(req.auth.user._id))?._id));
    chat.relationship = chat.group ? null : await relationshipPayload(req.auth.user, other);
    const io = req.app.get("io");
    chat.participants = await Promise.all(chat.participants.map(async (person) => ({
      _id: person._id,
      name: person.name,
      avatarUrl: person.avatarUrl,
      status: person.status,
      presence: await visiblePresence(io, req.auth.user._id, person)
    })));
    delete chat.settings;
  }));
  res.json({ data: { chats } });
});

router.post("/", async (req, res) => {
  const body = plainObject(req.body || {}, "Chat request");
  const ids = Array.isArray(body.participantIds) ? body.participantIds.map((id) => objectId(id, "Participant id")) : [];
  if (!ids.length) throw validationError("At least one other participant is required.");
  const unique = [...new Set([String(req.auth.user._id), ...ids.map(String)])];
  const users = await User.find({ _id: { $in: unique }, deletedAt: null });
  if (users.length !== unique.length) return res.status(404).json({ error: { code: "PARTICIPANT_NOT_FOUND", message: "A participant was not found." } });
  for (const user of users) if (String(user._id) !== String(req.auth.user._id) && !(await canInteract(req.auth.user, user, "whoCanSendMessages"))) return res.status(403).json({ error: { code: "MESSAGING_NOT_ALLOWED", message: "Messaging is not available with one of these people." } });
  let chat = unique.length === 2 ? await Chat.findOne({ participants: { $all: unique }, $expr: { $eq: [{ $size: "$participants" }, 2] } }) : null;
  if (!chat) chat = await Chat.create({ participants: unique, group: unique.length > 2, title: body.title || null });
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
  const clientId = requireString(req.body.clientId || String(Date.now()), "Client id", { max: 100 });
  const existing = await Message.findOne({ chat: chat._id, sender: req.auth.user._id, clientId }).populate("sender", "name avatarUrl");
  const readableIds = await readableReceiptUsers(chat.participants);
  if (existing) return res.json({ data: messagePayload(existing, null, readableIds) });
  const attachment = req.body.attachment ? await assertOwnedAttachment({ url: req.body.attachment.url, userId: req.auth.user._id, purpose: "message" }) : undefined;
  const replyTo = req.body.replyTo ? objectId(req.body.replyTo, "Reply message id") : null;
  if (replyTo && !(await Message.exists({ _id: replyTo, chat: chat._id, deletedAt: null }))) throw validationError("The message being replied to was not found in this conversation.");
  const message = await Message.create({ chat: chat._id, sender: req.auth.user._id, clientId, body: requireString(req.body.body, "Message", { max: 4000 }), emotion: EMOTION_KEYS[req.body.emotion] || req.body.emotion || null, attachment, replyTo });
  if (await hasOtherSocket(req.app.get("io"), "chat:" + chat._id, req.auth.user._id)) { message.deliveredAt = new Date(); await message.save(); }
  chat.lastMessageAt = new Date();
  await chat.save();
  const populated = await Message.findById(message._id).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } });
  const recipients = await User.find({ _id: { $in: chat.participants, $ne: req.auth.user._id }, deletedAt: null });
  for (const recipient of recipients) {
    const settings = chat.settings.find((row) => String(row.user) === String(recipient._id));
    if (!activeMute(settings)) await createNotification({ app: req.app, user: recipient, actor: req.auth.user, kind: "message", entityId: chat._id, title: "New message", body: req.auth.user.name + " sent you a message." });
  }
  const payload = messagePayload(populated, null, readableIds);
  req.app.get("io")?.to("chat:" + chat._id).emit("message:new", payload);
  res.status(201).json({ data: payload });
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
  for (const recipient of recipients) {
    const settings = targetChat.settings.find((row) => String(row.user) === String(recipient._id));
    if (!activeMute(settings)) await createNotification({ app: req.app, user: recipient, actor: req.auth.user, kind: "message", entityId: targetChat._id, title: "A message was forwarded", body: req.auth.user.name + " forwarded a message to your conversation." });
  }
  res.status(201).json({ data: payload });
});

router.post("/:id/read", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  const ids = Array.isArray(req.body.messageIds) ? req.body.messageIds.map((id) => objectId(id, "Message id")) : [];
  if (ids.length) {
    const unread = await Message.find({ _id: { $in: ids }, chat: chat._id, sender: { $ne: req.auth.user._id }, "readBy.user": { $ne: req.auth.user._id } }).select("_id").lean();
    if (unread.length) await Message.updateMany({ _id: { $in: unread.map((row) => row._id) } }, { $push: { readBy: { user: req.auth.user._id, readAt: new Date() } } });
  }
  if (req.auth.user.privacy?.readReceipts !== false) req.app.get("io")?.to("chat:" + chat._id).emit("message:read", { chat: chat._id, userId: req.auth.user._id, messageIds: ids });
  res.json({ data: { ok: true } });
});

router.post("/:id/leave", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !chat.group || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "GROUP_NOT_FOUND", message: "Group conversation not found." } });
  if (chat.participants.length <= 2) return res.status(409).json({ error: { code: "GROUP_TOO_SMALL", message: "This group cannot be left until another member is added." } });
  chat.participants = chat.participants.filter((id) => String(id) !== String(req.auth.user._id));
  chat.settings = chat.settings.filter((row) => String(row.user) !== String(req.auth.user._id));
  await chat.save();
  req.app.get("io")?.to("chat:" + chat._id).emit("chat:member-left", { chat: chat._id, userId: req.auth.user._id });
  res.json({ data: { chatId: chat._id, left: true } });
});

module.exports = router;
