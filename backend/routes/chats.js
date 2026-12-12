const express = require("express");
const Chat = require("../../models/Chat");
const Message = require("../../models/Message");
const User = require("../../models/User");
const Friendship = require("../../models/Friendship");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { objectId, pagination, requireString, optionalString, validationError, dateValue, plainObject, enumValue } = require("../middleware/validation");
const { canInteract, isBlocked } = require("../services/privacy");
const { createNotificationsBatch } = require("../services/notifications");
const { blockedPairIds, filterReadBy, hasOnlineSockets, readableReceiptUsers, visiblePresenceForTargets } = require("../services/chat-privacy");
const { removeUserFromChatRoom, sendChatMessage } = require("../services/chat-messages");
const { markMessagesRead } = require("../services/read-receipts");
const { getMutualFriendsByTarget } = require("../services/friendships");

const router = express.Router();
const CHAT_REACTION_EMOJIS = new Set(["\u{1F600}","\u{1F606}","\u{1F605}","\u{1F602}","\u{1F923}","\u{1F60A}","\u{1F642}","\u{1F607}","\u{1F610}","\u{1F618}","\u{1F61A}","\u{1F60B}","\u{1F609}","\u{1F61D}","\u{1F61B}","\u{1F911}","\u{1F917}","\u{1F60E}","\u{1F614}","\u{1F61F}","\u{1F641}","\u{2639}\u{FE0F}","\u{1F61E}","\u{1F623}","\u{1F616}","\u{1F629}","\u{1F62B}","\u{1F62E}","\u{1F626}","\u{1F627}","\u{1F62F}","\u{1F632}","\u{1F635}","\u{1F633}","\u{1F631}","\u{1F628}","\u{1F62A}","\u{1F634}","\u{1F644}","\u{1F914}","\u{1F928}","\u{1F62C}","\u{1F910}","\u{1F922}","\u{1F927}","\u{1F47F}","\u{1F4A9}","\u{1F47B}","\u{1F480}","\u{2620}\u{FE0F}","\u{1F47D}","\u{1F47E}","\u{1F916}","\u{1F383}","\u{1F640}","\u{1F63F}","\u{1F63E}","\u{1F64C}","\u{1F44F}","\u{1F64F}","\u{1F91D}","\u{1F44D}","\u{270C}\u{FE0F}","\u{1F918}","\u{1F44C}","\u{1F449}","\u{1F448}","\u{261D}\u{FE0F}","\u{1F447}","\u{1F44B}","\u{1F595}","\u{270D}\u{FE0F}","\u{1F4F1}","\u{1F485}","\u{1F48D}","\u{1F484}","\u{1F48B}","\u{1F444}","\u{1F445}","\u{2764}\u{FE0F}","\u{1F9E1}","\u{1F49B}","\u{1F49A}","\u{1F499}","\u{1F49C}","\u{1F90E}","\u{1F5A4}","\u{1F90D}","\u{1F494}","\u{1F495}","\u{1F49E}","\u{1F493}","\u{1F497}","\u{1F496}","\u{1F498}","\u{1F49D}"]);
const MESSAGE_EDIT_WINDOW_MS = 15 * 60 * 1000;

function participant(chat, userId) {
  return chat.participants.some((id) => String(id._id || id) === String(userId));
}

function groupOwner(chat, userId) {
  return String(chat.owner || "") === String(userId);
}

function groupAdmin(chat, userId) {
  return (chat.admins || []).some((id) => String(id) === String(userId));
}

function groupManager(chat, userId) {
  return groupOwner(chat, userId) || groupAdmin(chat, userId);
}

function groupUpdatePayload(chat, action, actorId, memberId = null) {
  return {
    chatId: String(chat._id),
    title: chat.title,
    owner: chat.owner,
    admins: chat.admins || [],
    participants: (chat.participants || []).map((id) => String(id._id || id)),
    action,
    actorId: String(actorId),
    memberId: memberId ? String(memberId) : null
  };
}

function emitGroupUpdate(io, chat, action, actorId, memberId = null, removedUserId = null) {
  if (!io || !chat) return;
  const payload = groupUpdatePayload(chat, action, actorId, memberId);
  for (const userId of payload.participants) {
    io.to("user:" + userId).emit("chat:updated", payload);
  }
  if (removedUserId) {
    io.to("user:" + String(removedUserId)).emit("chat:removed", { chatId: String(chat._id) });
  }
}

function messagePayload(message, pin = null, readableIds = null, hiddenSenderIds = new Set()) {
  const deleted = Boolean(message.deletedAt);
  const replyTo = message.replyTo?.deletedAt
    ? { _id: message.replyTo._id, sender: message.replyTo.sender, body: "This message was deleted.", deletedAt: message.replyTo.deletedAt }
    : message.replyTo;
  const visibleReplyTo = replyTo && hiddenSenderIds.has(String(replyTo.sender?._id || replyTo.sender)) ? null : replyTo;
  return { id: message._id, chat: message.chat, clientId: message.clientId, sender: message.sender, body: deleted ? "This message was deleted." : message.body, emotion: deleted ? null : message.emotion, attachment: deleted ? null : message.attachment, replyTo: deleted ? null : visibleReplyTo, forwardedFrom: deleted ? null : message.forwardedFrom, editedAt: message.editedAt, deletedAt: message.deletedAt, reactions: message.reactions || [], deliveredAt: message.deliveredAt, readBy: filterReadBy(message.readBy, readableIds), createdAt: message.createdAt, pinned: Boolean(pin), pinnedAt: pin?.pinnedAt || null };
}

async function pinnedMessagesPayload(chat, readableIds = null, hiddenSenderIds = new Set()) {
  const refs = Array.isArray(chat?.pinnedMessages) ? chat.pinnedMessages : [];
  if (!refs.length) return [];
  if (!readableIds) readableIds = await readableReceiptUsers(chat.participants);
  const ids = refs.map((ref) => ref.message);
  const rows = await Message.find({ _id: { $in: ids }, chat: chat._id, deletedAt: null, ...(hiddenSenderIds.size ? { sender: { $nin: [...hiddenSenderIds] } } : {}) }).sort({ createdAt: -1 }).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } }).lean();
  const byId = new Map(rows.map((row) => [String(row._id), row]));
  return refs.map((ref) => {
    const message = byId.get(String(ref.message));
    if (!message) return null;
    return { message: messagePayload(message, ref, readableIds, hiddenSenderIds), pinnedAt: ref.pinnedAt, pinnedBy: ref.pinnedBy };
  }).filter(Boolean).sort((a, b) => new Date(b.pinnedAt || 0) - new Date(a.pinnedAt || 0));
}

async function emitPinnedUpdate(io, chat, messageId, pinned) {
  if (!io || !chat?.participants?.length) return;
  const participantIds = chat.participants.map((id) => id?._id || id);
  const readableIds = await readableReceiptUsers(participantIds);
  await Promise.all(participantIds.map(async (viewerId) => {
    const hiddenIds = chat.group ? await blockedPairIds(viewerId, participantIds) : new Set();
    const pinnedMessages = await pinnedMessagesPayload(chat, readableIds, hiddenIds);
    io.to("user:" + viewerId).emit("message:pinned", { chat: chat._id, messageId, pinned, pinnedMessages });
  }));
}

async function emitMessageUpdate(io, chat, message, pin = null) {
  if (!io || !chat?.participants?.length || !message) return;
  const participantIds = chat.participants.map((id) => id?._id || id);
  const readableIds = await readableReceiptUsers(participantIds);
  await Promise.all(participantIds.map(async (viewerId) => {
    const hiddenIds = chat.group ? await blockedPairIds(viewerId, participantIds) : new Set();
    const senderId = String(message.sender?._id || message.sender?.id || message.sender);
    if (hiddenIds.has(senderId)) return;
    io.to("user:" + viewerId).emit("message:updated", messagePayload(message, pin, readableIds, hiddenIds));
  }));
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

function messageCursor(value) {
  try {
    const parsed = JSON.parse(Buffer.from(String(value), "base64url").toString("utf8"));
    if (!parsed?.createdAt || !parsed?.id) throw new Error("legacy cursor");
    return { createdAt: dateValue(parsed.createdAt, "Cursor"), id: objectId(parsed.id, "Cursor") };
  } catch {
    return { createdAt: dateValue(value, "Cursor"), id: null };
  }
}

function messageCursorValue(item) {
  return Buffer.from(JSON.stringify({ createdAt: item.createdAt.toISOString(), id: String(item._id) })).toString("base64url");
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
    muteLabel: muted ? (settings?.muteLabel === "always" ? "forever" : settings?.muteLabel || "forever") : null
  };
}

function relationshipPayload(viewer, target, friendship, hasMutualFriend) {
  if (!target) return null;
  const blockedByMe = isBlocked(viewer, target._id);
  const blockedByThem = isBlocked(target, viewer._id);
  const status = friendship?.status === "accepted"
    ? "friends"
    : friendship?.status === "pending"
      ? String(friendship.requestedBy) === String(viewer._id) ? "pending-sent" : "pending-received"
      : "none";
  const requestAllowed = status === "none" && !blockedByMe && !blockedByThem && target.privacy?.whoCanSendFriendRequests !== "no-one" && (target.privacy?.whoCanSendFriendRequests !== "friends-of-friends" || hasMutualFriend);
  const messagingAllowed = !blockedByMe && !blockedByThem && target.privacy?.whoCanSendMessages !== "no-one" && (target.privacy?.whoCanSendMessages !== "friends" || status === "friends");
  return { status, blockedByMe, blockedByThem, requestAllowed, messagingAllowed };
}

async function privateInteractionAllowed(chat, user) {
  if (chat.group) return true;
  const otherId = chat.participants.find((id) => String(id._id || id) !== String(user._id));
  if (!otherId) return false;
  const [actor, other] = await Promise.all([
    User.findOne({ _id: user._id, deletedAt: null, deactivatedAt: null }).select("blockedUsers privacy").lean(),
    User.findOne({ _id: otherId, deletedAt: null, deactivatedAt: null }).select("blockedUsers privacy").lean()
  ]);
  return Boolean(actor && other) && await canInteract(actor, other, "whoCanSendMessages");
}

function chatAccessError(res, code = "INTERACTION_NOT_ALLOWED") {
  return res.status(403).json({ error: { code, message: "This interaction is no longer available." } });
}

async function emitConversationUpdate(io, chat, message, excludedIds = new Set()) {
  if (!io || !chat?.participants?.length || !message) return;
  const participantIds = chat.participants.map((userId) => userId?._id || userId);
  const readableIds = await readableReceiptUsers(participantIds);
  await Promise.all(participantIds.map(async (userId) => {
    const id = String(userId);
    if (excludedIds.has(id)) return;
    const hiddenIds = chat.group ? await blockedPairIds(userId, participantIds) : new Set();
    const latestMessage = await Message.findOne({ chat: chat._id, ...(hiddenIds.size ? { sender: { $nin: [...hiddenIds] } } : {}) }).sort({ createdAt: -1, _id: -1 }).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } }).lean();
    const safeMessage = latestMessage ? messagePayload(latestMessage, null, readableIds, hiddenIds) : null;
    const unreadQuery = { chat: chat._id, deletedAt: null, sender: { $ne: userId }, "readBy.user": { $ne: userId } };
    if (hiddenIds.size) unreadQuery.sender.$nin = [...hiddenIds];
    const unreadCount = await Message.countDocuments(unreadQuery);
    io.to("user:" + id).emit("conversation:updated", {
      chat: chat._id,
      chatId: chat._id,
      message: safeMessage,
      lastMessage: safeMessage,
      lastMessageAt: safeMessage?.createdAt || null,
      unreadCount
    });
  }));
}

async function notifyMessageChange({ app, chat, actor, message, change }) {
  try {
    const recipients = await User.find({
      _id: { $in: chat.participants, $ne: actor._id },
      deletedAt: null,
      deactivatedAt: null
    }).select("notificationPreferences blockedUsers dnd");
    const eligibleRecipients = recipients.filter((recipient) => {
      const settings = chat.settings?.find((row) => String(row.user) === String(recipient._id));
      return !activeMute(settings);
    });
    if (!eligibleRecipients.length) return;

    const edited = change === "edited";
    const version = message.editVersion || message.editedAt?.getTime() || "legacy";
    await createNotificationsBatch({
      app,
      users: eligibleRecipients,
      actor,
      kind: "message",
      entityId: chat._id,
      dedupeKey: edited
        ? `message:edited:${message._id}:${version}`
        : `message:deleted:${message._id}`,
      title: edited ? "Message edited" : "Message deleted",
      body: actor.name + (edited ? " edited a message." : " deleted a message.")
    });
  } catch (error) {
    console.warn(JSON.stringify({
      level: "warn",
      event: "chat.message_change_notification_failed",
      change,
      code: error.code || error.name || "ERROR"
    }));
  }
}

async function findDirectChat(pairKey, participants) {
  const exactParticipants = {
    group: { $ne: true },
    participants: { $all: participants },
    $expr: { $eq: [{ $size: "$participants" }, 2] }
  };
  let chat = await Chat.findOne({ ...exactParticipants, pairKey });
  if (!chat) chat = await Chat.findOne({ ...exactParticipants, directKey: pairKey });
  if (!chat) chat = await Chat.findOne(exactParticipants);
  return chat;
}

async function latestMessagesByChat(chatIds, blockedIdsByChat = new Map()) {
  if (!chatIds.length) return new Map();
  const visibleChats = chatIds.map((chatId) => {
    const blockedIds = blockedIdsByChat.get(String(chatId));
    return blockedIds?.size ? { chat: chatId, sender: { $nin: [...blockedIds].map((id) => objectId(id, "User id")) } } : { chat: chatId };
  });
  const latest = await Message.aggregate([
    { $match: { $or: visibleChats } },
    { $sort: { createdAt: -1, _id: -1 } },
    { $group: { _id: "$chat", message: { $first: "$$ROOT" } } }
  ]);
  const ids = latest.map((row) => row.message?._id).filter(Boolean);
  const populated = await Message.find({ _id: { $in: ids } }).populate("sender", "name avatarUrl").lean();
  const byId = new Map(populated.map((message) => [String(message._id), message]));
  return new Map(latest.map((row) => [String(row._id), byId.get(String(row.message._id))]).filter(([, message]) => message));
}

async function unreadCountsByChat(chatIds, userId, blockedIdsByChat = new Map()) {
  if (!chatIds.length) return new Map();
  const visibleChats = chatIds.map((chatId) => {
    const blockedIds = blockedIdsByChat.get(String(chatId));
    return blockedIds?.size ? { chat: chatId, sender: { $nin: [userId, ...[...blockedIds].map((id) => objectId(id, "User id"))] } } : { chat: chatId };
  });
  const rows = await Message.aggregate([
    { $match: { $or: visibleChats, deletedAt: null, sender: { $ne: userId }, "readBy.user": { $ne: userId } } },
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
  const blockedIds = await blockedPairIds(req.auth.user._id, chats.flatMap((chat) => chat.participants || []));
  const blockedIdsByChat = new Map(chats.map((chat) => [String(chat._id), new Set((chat.participants || []).map((id) => String(id?._id || id)).filter((id) => blockedIds.has(id)))]));
  const [lastMessages, unreadCounts, readableIds] = await Promise.all([
    latestMessagesByChat(chatIds, blockedIdsByChat),
    unreadCountsByChat(chatIds, req.auth.user._id, blockedIdsByChat),
    readableReceiptUsers(chats.flatMap((chat) => chat.participants || []))
  ]);
  const directIds = [...new Set(chats.filter((chat) => !chat.group).flatMap((chat) => chat.participants.filter((person) => String(person._id) !== String(req.auth.user._id)).map((person) => String(person._id))))];
  const directUsers = directIds.length ? await User.find({ _id: { $in: directIds }, deletedAt: null, deactivatedAt: null }).select("privacy blockedUsers deletedAt deactivatedAt").lean() : [];
  const directById = new Map(directUsers.map((user) => [String(user._id), user]));
  const [directFriendships, mutualFriendsByTarget] = await Promise.all([
    directIds.length
      ? Friendship.find({ $or: [{ userA: req.auth.user._id, userB: { $in: directIds } }, { userB: req.auth.user._id, userA: { $in: directIds } }] }).lean()
      : [],
    getMutualFriendsByTarget(req.auth.user, directUsers)
  ]);
  const friendshipByOther = new Map(directFriendships.map((friendship) => [
    String(friendship.userA) === String(req.auth.user._id) ? String(friendship.userB) : String(friendship.userA),
    friendship
  ]));
  const presenceTargets = [...new Map(chats.flatMap((chat) => chat.participants || []).filter((person) => String(person._id) !== String(req.auth.user._id)).map((person) => [String(person._id), person])).values()];
  const presenceValues = await visiblePresenceForTargets(req.app.get("io"), req.auth.user, presenceTargets);
  const presenceById = new Map(presenceTargets.map((person, index) => [String(person._id), presenceValues[index]]));
  await Promise.all(chats.map(async (chat) => {
    const lastMessage = lastMessages.get(String(chat._id));
    const unreadCount = unreadCounts.get(String(chat._id)) || 0;
    chat.lastMessage = lastMessage ? messagePayload(lastMessage, null, readableIds, blockedIdsByChat.get(String(chat._id))) : null;
    chat.unreadCount = unreadCount;
    const ownSettings = chat.settings?.find((row) => String(row.user) === String(req.auth.user._id));
    chat.mySettings = settingsPayload(ownSettings);
    const other = chat.group ? null : directById.get(String(chat.participants.find((person) => String(person._id) !== String(req.auth.user._id))?._id));
    chat.relationship = chat.group ? null : relationshipPayload(
      req.auth.user,
      other,
      other && friendshipByOther.get(String(other._id)),
      other && (mutualFriendsByTarget.get(String(other._id)) || []).length > 0
    );
    if (!chat.group && !other) chat.relationship = { status: "unavailable", blockedByMe: false, blockedByThem: false, requestAllowed: false };
    if (!chat.group && (!other || chat.relationship?.messagingAllowed === false)) {
      chat.lastMessage = null;
      chat.unreadCount = 0;
    }
    chat.participants = chat.participants.map((person) => {
      const isSelf = String(person._id) === String(req.auth.user._id);
      const hideProfile = Boolean(chat.group) && !isSelf && person.privacy?.profileVisibility === "private";
      return {
        _id: person._id,
        name: hideProfile ? "Private member" : person.name,
        avatarUrl: hideProfile ? null : person.avatarUrl,
        status: hideProfile ? null : person.status,
        presence: presenceById.get(String(person._id)) || { online: false, lastSeenAt: null }
      };
    });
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
  const unique = [...new Set([String(req.auth.user._id).toLowerCase(), ...ids.map((id) => String(id).toLowerCase())])];
  const users = await User.find({ _id: { $in: unique }, deletedAt: null, deactivatedAt: null });
  if (users.length !== unique.length) return res.status(404).json({ error: { code: "PARTICIPANT_NOT_FOUND", message: "A participant was not found." } });
  for (const user of users) if (String(user._id) !== String(req.auth.user._id) && !(await canInteract(req.auth.user, user, "whoCanSendMessages"))) return res.status(403).json({ error: { code: "MESSAGING_NOT_ALLOWED", message: "Messaging is not available with one of these people." } });
  if (unique.length < 2) throw validationError("At least one other participant is required.");
  const pairKey = unique.length === 2 ? [...unique].sort().join(":") : null;
  let chat = pairKey ? await findDirectChat(pairKey, unique) : null;
  let created = false;
  if (!chat) {
    try {
      const chatData = { participants: unique, group: unique.length > 2, title: unique.length > 2 ? title : null };
      if (pairKey) chatData.pairKey = pairKey;
      else {
        chatData.owner = req.auth.user._id;
        chatData.admins = [req.auth.user._id];
      }
      chat = await Chat.create(chatData);
      created = true;
    } catch (error) {
      if (error.code !== 11000 || !pairKey) throw error;
      chat = await findDirectChat(pairKey, unique);
      if (!chat) throw error;
    }
  }
  if (pairKey && chat.pairKey !== pairKey) {
    chat.pairKey = pairKey;
    try {
      await chat.save();
    } catch (error) {
      if (error.code !== 11000) throw error;
      const raced = await findDirectChat(pairKey, unique);
      if (!raced) throw error;
      chat = raced;
    }
  }
  await chat.populate("participants", "name avatarUrl status");
  res.status(created ? 201 : 200).json({ data: { chat } });
});

router.patch("/:id", async (req, res) => {
  const chatId = objectId(req.params.id, "Chat id");
  const body = plainObject(req.body || {}, "Group information");
  if (!Object.prototype.hasOwnProperty.call(body, "title") || Object.keys(body).some((key) => key !== "title")) {
    throw validationError("A group title is required.");
  }
  const title = body.title === null ? null : optionalString(body.title, "Group title", { max: 120 }) || null;
  const chat = await Chat.findById(chatId);
  if (!chat || !chat.group) return res.status(404).json({ error: { code: "GROUP_NOT_FOUND", message: "Group conversation not found." } });
  if (!groupManager(chat, req.auth.user._id)) return res.status(403).json({ error: { code: "GROUP_FORBIDDEN", message: "Only a group administrator can update group information." } });
  const updated = await Chat.findOneAndUpdate(
    { _id: chatId, group: true, $or: [{ owner: req.auth.user._id }, { admins: req.auth.user._id }] },
    { $set: { title } },
    { returnDocument: "after", runValidators: true }
  );
  if (!updated) return res.status(409).json({ error: { code: "GROUP_CHANGED", message: "Group permissions changed. Refresh and try again." } });
  emitGroupUpdate(req.app.get("io"), updated, "information-updated", req.auth.user._id);
  res.json({ data: { chatId: updated._id, title: updated.title } });
});

router.post("/:id/members", async (req, res) => {
  const chatId = objectId(req.params.id, "Chat id");
  const body = plainObject(req.body || {}, "Group member");
  const memberId = objectId(body.userId, "User id");
  if (Object.keys(body).some((key) => key !== "userId")) throw validationError("Group member input is invalid.");
  const chat = await Chat.findById(chatId);
  if (!chat || !chat.group) return res.status(404).json({ error: { code: "GROUP_NOT_FOUND", message: "Group conversation not found." } });
  if (!groupManager(chat, req.auth.user._id)) return res.status(403).json({ error: { code: "GROUP_FORBIDDEN", message: "Only a group administrator can add members." } });
  const member = await User.findOne({ _id: memberId, deletedAt: null, deactivatedAt: null });
  if (!member) return res.status(404).json({ error: { code: "USER_NOT_FOUND", message: "User not found." } });
  if (!(await canInteract(req.auth.user, member, "whoCanSendMessages"))) {
    return res.status(403).json({ error: { code: "MESSAGING_NOT_ALLOWED", message: "Messaging is not available with this person." } });
  }
  if (participant(chat, memberId)) return res.status(409).json({ error: { code: "MEMBER_ALREADY_PRESENT", message: "This user is already in the group." } });
  const updated = await Chat.findOneAndUpdate(
    {
      _id: chatId,
      group: true,
      participants: { $ne: memberId },
      $or: [{ owner: req.auth.user._id }, { admins: req.auth.user._id }]
    },
    {
      $addToSet: {
        participants: memberId,
        settings: { user: memberId, pinned: false, archived: false, muted: false, mutedUntil: null, muteLabel: null }
      }
    },
    { returnDocument: "after", runValidators: true }
  );
  if (!updated) return res.status(409).json({ error: { code: "GROUP_CHANGED", message: "The group changed. Refresh and try again." } });
  emitGroupUpdate(req.app.get("io"), updated, "member-added", req.auth.user._id, memberId);
  res.status(201).json({ data: { chatId: updated._id, memberId } });
});

router.delete("/:id/members/:userId", async (req, res) => {
  const chatId = objectId(req.params.id, "Chat id");
  const memberId = objectId(req.params.userId, "User id");
  const chat = await Chat.findById(chatId);
  if (!chat || !chat.group) return res.status(404).json({ error: { code: "GROUP_NOT_FOUND", message: "Group conversation not found." } });
  if (!groupManager(chat, req.auth.user._id)) return res.status(403).json({ error: { code: "GROUP_FORBIDDEN", message: "Only a group administrator can remove members." } });
  if (!participant(chat, memberId)) return res.status(404).json({ error: { code: "MEMBER_NOT_FOUND", message: "Group member not found." } });
  if (groupOwner(chat, memberId)) return res.status(409).json({ error: { code: "OWNER_TRANSFER_REQUIRED", message: "Transfer group ownership before removing the owner." } });
  if (!groupOwner(chat, req.auth.user._id) && groupAdmin(chat, memberId)) {
    return res.status(403).json({ error: { code: "GROUP_FORBIDDEN", message: "Only the group owner can remove an administrator." } });
  }
  if (chat.participants.length <= 2) return res.status(409).json({ error: { code: "GROUP_TOO_SMALL", message: "A group must have at least two members." } });

  const filters = [
    { _id: chatId, group: true, participants: memberId, owner: { $ne: memberId }, $expr: { $gt: [{ $size: "$participants" }, 2] } },
    groupAdmin(chat, memberId)
      ? { owner: req.auth.user._id }
      : { $or: [{ owner: req.auth.user._id }, { admins: req.auth.user._id }] }
  ];
  if (!groupOwner(chat, req.auth.user._id)) filters.push({ admins: { $ne: memberId } });
  const updated = await Chat.findOneAndUpdate(
    { $and: filters },
    { $pull: { participants: memberId, admins: memberId, settings: { user: memberId } } },
    { returnDocument: "after", runValidators: true }
  );
  if (!updated) return res.status(409).json({ error: { code: "GROUP_CHANGED", message: "The group changed. Refresh and try again." } });
  emitGroupUpdate(req.app.get("io"), updated, "member-removed", req.auth.user._id, memberId, memberId);
  req.app.get("io")?.to("chat:" + chatId).emit("chat:member-left", { chat: chatId, userId: memberId });
  await removeUserFromChatRoom(req.app.get("io"), chatId, memberId);
  res.json({ data: { chatId: updated._id, memberId, removed: true } });
});

router.post("/:id/admins/:userId", async (req, res) => {
  const chatId = objectId(req.params.id, "Chat id");
  const adminId = objectId(req.params.userId, "User id");
  const chat = await Chat.findById(chatId);
  if (!chat || !chat.group) return res.status(404).json({ error: { code: "GROUP_NOT_FOUND", message: "Group conversation not found." } });
  if (!groupOwner(chat, req.auth.user._id)) return res.status(403).json({ error: { code: "GROUP_FORBIDDEN", message: "Only the group owner can manage administrators." } });
  if (!participant(chat, adminId)) return res.status(404).json({ error: { code: "MEMBER_NOT_FOUND", message: "Group member not found." } });
  if (!(await User.exists({ _id: adminId, deletedAt: null, deactivatedAt: null }))) {
    return res.status(409).json({ error: { code: "USER_UNAVAILABLE", message: "An unavailable account cannot be a group administrator." } });
  }
  const updated = await Chat.findOneAndUpdate(
    { _id: chatId, group: true, owner: req.auth.user._id, participants: adminId },
    { $addToSet: { admins: adminId } },
    { returnDocument: "after", runValidators: true }
  );
  if (!updated) return res.status(409).json({ error: { code: "GROUP_CHANGED", message: "The group changed. Refresh and try again." } });
  emitGroupUpdate(req.app.get("io"), updated, "administrator-added", req.auth.user._id, adminId);
  res.json({ data: { chatId: updated._id, adminId } });
});

router.delete("/:id/admins/:userId", async (req, res) => {
  const chatId = objectId(req.params.id, "Chat id");
  const adminId = objectId(req.params.userId, "User id");
  const chat = await Chat.findById(chatId);
  if (!chat || !chat.group) return res.status(404).json({ error: { code: "GROUP_NOT_FOUND", message: "Group conversation not found." } });
  if (!groupOwner(chat, req.auth.user._id)) return res.status(403).json({ error: { code: "GROUP_FORBIDDEN", message: "Only the group owner can manage administrators." } });
  if (groupOwner(chat, adminId)) return res.status(409).json({ error: { code: "OWNER_IS_ADMIN", message: "The group owner must remain an administrator." } });
  if (!participant(chat, adminId) || !groupAdmin(chat, adminId)) return res.status(404).json({ error: { code: "ADMIN_NOT_FOUND", message: "Group administrator not found." } });
  const updated = await Chat.findOneAndUpdate(
    { _id: chatId, group: true, owner: req.auth.user._id, admins: adminId },
    { $pull: { admins: adminId } },
    { returnDocument: "after", runValidators: true }
  );
  if (!updated) return res.status(409).json({ error: { code: "GROUP_CHANGED", message: "The group changed. Refresh and try again." } });
  emitGroupUpdate(req.app.get("io"), updated, "administrator-removed", req.auth.user._id, adminId);
  res.json({ data: { chatId: updated._id, adminId, removed: true } });
});

router.post("/:id/owner", async (req, res) => {
  const chatId = objectId(req.params.id, "Chat id");
  const body = plainObject(req.body || {}, "Group owner");
  const ownerId = objectId(body.userId, "User id");
  if (Object.keys(body).some((key) => key !== "userId")) throw validationError("Group owner input is invalid.");
  const chat = await Chat.findById(chatId);
  if (!chat || !chat.group) return res.status(404).json({ error: { code: "GROUP_NOT_FOUND", message: "Group conversation not found." } });
  if (!groupOwner(chat, req.auth.user._id)) return res.status(403).json({ error: { code: "GROUP_FORBIDDEN", message: "Only the group owner can transfer ownership." } });
  if (!participant(chat, ownerId)) return res.status(404).json({ error: { code: "MEMBER_NOT_FOUND", message: "The new owner must be a group member." } });
  if (!(await User.exists({ _id: ownerId, deletedAt: null, deactivatedAt: null }))) {
    return res.status(409).json({ error: { code: "USER_UNAVAILABLE", message: "Ownership cannot be transferred to an unavailable account." } });
  }
  const updated = await Chat.findOneAndUpdate(
    { _id: chatId, group: true, owner: req.auth.user._id, participants: ownerId },
    { $set: { owner: ownerId }, $addToSet: { admins: ownerId } },
    { returnDocument: "after", runValidators: true }
  );
  if (!updated) return res.status(409).json({ error: { code: "GROUP_CHANGED", message: "The group changed. Refresh and try again." } });
  emitGroupUpdate(req.app.get("io"), updated, "owner-transferred", req.auth.user._id, ownerId);
  res.json({ data: { chatId: updated._id, ownerId } });
});

router.patch("/:id/settings", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  const body = plainObject(req.body || {}, "Conversation settings");
  const allowed = ["pinned", "archived", "muted"];
  const muteDurations = ["8h", "1w", "forever", "always"];
  const keys = Object.keys(body);
  if (!keys.length || keys.some((key) => key !== "muteDuration" && !allowed.includes(key))) throw validationError("Set one or more valid conversation settings.");
  if (body.muteDuration !== undefined && (!muteDurations.includes(body.muteDuration) || body.muted !== true)) throw validationError("Mute duration is invalid.");
  if (keys.some((key) => key !== "muteDuration" && typeof body[key] !== "boolean")) throw validationError("Conversation settings must be true or false.");
  let settings = chat.settings.find((row) => String(row.user) === String(req.auth.user._id));
  if (!settings) { chat.settings.push({ user: req.auth.user._id }); settings = chat.settings[chat.settings.length - 1]; }
  for (const key of allowed) if (body[key] !== undefined) settings[key] = body[key];
  if (body.muted === false) { settings.mutedUntil = null; settings.muteLabel = null; }
  if (body.muted === true) {
    const duration = body.muteDuration || settings.muteLabel || "forever";
    settings.muteLabel = duration === "always" ? "forever" : duration;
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
  const blockedIds = chat.group ? await blockedPairIds(req.auth.user._id, chat.participants) : new Set();
  if (blockedIds.size) query.sender = { $nin: [...blockedIds].map((id) => objectId(id, "User id")) };
  if (cursor) {
    const parsed = messageCursor(cursor);
    query.$and = parsed.id
      ? [{ $or: [{ createdAt: { $lt: parsed.createdAt } }, { createdAt: parsed.createdAt, _id: { $lt: parsed.id } }] }]
      : [{ createdAt: { $lt: parsed.createdAt } }];
  }
  if (req.query.search) {
  const search = String(req.query.search).trim().slice(0, 80);
  if (search) {
    query.deletedAt = null;
    query.$text = { $search: search };
  }
}
  const rows = await Message.find(query).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } }).lean();
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  const readableIds = await readableReceiptUsers(chat.participants);
  const pinnedMessages = await pinnedMessagesPayload(chat, readableIds, blockedIds);
  const pinsById = new Map(pinnedMessages.map((pin) => [String(pin.message.id), pin]));
  res.json({ data: { items: items.reverse().map((item) => messagePayload(item, pinsById.get(String(item._id)), readableIds, blockedIds)), pinnedMessages, nextCursor: hasMore ? messageCursorValue(rows[limit - 1]) : null } });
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
  const messageId = objectId(req.params.messageId, "Message id");
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "MESSAGE_NOT_FOUND", message: "Message not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  const body = requireString(req.body.body, "Message", { max: 4000 });
  const now = new Date();
  const itemFilter = {
    _id: messageId,
    chat: chat._id,
    sender: req.auth.user._id,
    deletedAt: null,
    createdAt: { $gte: new Date(now.getTime() - MESSAGE_EDIT_WINDOW_MS) },
    body: { $ne: body }
  };
  let item = await Message.findOneAndUpdate(itemFilter, {
    $set: { body, editedAt: now },
    $inc: { editVersion: 1 }
  }, { returnDocument: "after", runValidators: true });
  const changed = Boolean(item);
  if (!item) {
    item = await Message.findOne({ _id: messageId, chat: chat._id, sender: req.auth.user._id });
    if (!item || item.deletedAt) return res.status(404).json({ error: { code: "MESSAGE_NOT_FOUND", message: "Message not found." } });
    if (item.body !== body && item.createdAt < new Date(now.getTime() - MESSAGE_EDIT_WINDOW_MS)) {
      return res.status(409).json({ error: { code: "MESSAGE_EDIT_EXPIRED", message: "Messages can only be edited for 15 minutes." } });
    }
    if (item.body !== body) return res.status(409).json({ error: { code: "MESSAGE_EDIT_CONFLICT", message: "The message changed before this edit could be saved." } });
  }
  const populated = await Message.findById(item._id).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } });
  const pin = (chat.pinnedMessages || []).find((ref) => String(ref.message) === String(item._id));
  const readableIds = await readableReceiptUsers(chat.participants);
  const payload = messagePayload(populated, pin, readableIds);
  if (!populated.deletedAt && populated.editedAt) {
    await notifyMessageChange({ app: req.app, chat, actor: req.auth.user, message: populated, change: "edited" });
  }
  if (changed) {
    const io = req.app.get("io");
    await emitMessageUpdate(io, chat, populated, pin);
    await emitConversationUpdate(io, chat, payload);
  }
  res.json({ data: payload });
});

router.delete("/:id/messages/:messageId", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  const messageId = objectId(req.params.messageId, "Message id");
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "MESSAGE_NOT_FOUND", message: "Message not found." } });
  if (!(await privateInteractionAllowed(chat, req.auth.user))) return chatAccessError(res);
  let item = await Message.findOneAndUpdate(
    { _id: messageId, chat: chat._id, sender: req.auth.user._id, deletedAt: null },
    { $set: { deletedAt: new Date(), body: "This message was deleted.", emotion: null }, $unset: { attachment: "" } },
    { returnDocument: "after", runValidators: true }
  );
  const changed = Boolean(item);
  if (!item) {
    item = await Message.findOne({ _id: messageId, chat: chat._id, sender: req.auth.user._id });
    if (!item || !item.deletedAt) return res.status(404).json({ error: { code: "MESSAGE_NOT_FOUND", message: "Message not found." } });
  }
  const updatedChat = await Chat.findOneAndUpdate(
    { _id: chat._id, "pinnedMessages.message": messageId },
    { $pull: { pinnedMessages: { message: messageId } } },
    { returnDocument: "after" }
  );
  const wasPinned = Boolean(updatedChat);
  if (updatedChat) chat.pinnedMessages = updatedChat.pinnedMessages;
  const populated = await Message.findById(item._id).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } });
  const readableIds = await readableReceiptUsers(chat.participants);
  const blockedIds = chat.group ? await blockedPairIds(req.auth.user._id, chat.participants) : new Set();
  const payload = messagePayload(populated, null, readableIds, blockedIds);
  const io = req.app.get("io");
  if (changed) await emitMessageUpdate(io, chat, populated);
  if (wasPinned) await emitPinnedUpdate(io, chat, item._id, false);
  await notifyMessageChange({ app: req.app, chat, actor: req.auth.user, message: populated, change: "deleted" });
  if (changed || wasPinned) await emitConversationUpdate(io, chat, payload);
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
    { returnDocument: "after" }
  );
  const storedChat = updatedChat || await Chat.findOne({ _id: chat._id, participants: req.auth.user._id });
  if (!storedChat) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  const blockedIds = storedChat.group ? await blockedPairIds(req.auth.user._id, storedChat.participants) : new Set();
  const pinnedMessages = await pinnedMessagesPayload(storedChat, null, blockedIds);
  const pinned = pinnedMessages.find((row) => String(row.message.id) === String(messageId));
  if (!pinned) return res.status(409).json({ error: { code: "PIN_FAILED", message: "The message could not be pinned." } });
  if (updatedChat) await emitPinnedUpdate(req.app.get("io"), storedChat, messageId, true);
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
    { returnDocument: "after" }
  );
  if (!updatedChat) return res.status(404).json({ error: { code: "PIN_NOT_FOUND", message: "This message is not pinned." } });
  const blockedIds = updatedChat.group ? await blockedPairIds(req.auth.user._id, updatedChat.participants) : new Set();
  const pinnedMessages = await pinnedMessagesPayload(updatedChat, null, blockedIds);
  await emitPinnedUpdate(req.app.get("io"), updatedChat, messageId, false);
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
  await item.save(); const readableIds = await readableReceiptUsers(chat.participants); const payload = messagePayload(item, null, readableIds); await emitMessageUpdate(req.app.get("io"), chat, item); res.json({ data: payload });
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
  const blockedIds = await blockedPairIds(req.auth.user._id, targetChat.participants);
  const recipientIds = targetChat.participants
    .map((participant) => String(participant?._id || participant))
    .filter((id) => id !== String(req.auth.user._id) && !blockedIds.has(id));
  if (recipientIds.length && (await hasOnlineSockets(req.app.get("io"), recipientIds)).size > 0) { forwarded.deliveredAt = new Date(); await forwarded.save(); }
  targetChat.lastMessageAt = forwarded.createdAt; await targetChat.save();
  const populated = await Message.findById(forwarded._id).populate("sender", "name avatarUrl").populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } }); const payload = messagePayload(populated, null, readableIds);
  const io = req.app.get("io");
  if (io) {
    let broadcast = io.to("chat:" + targetChat._id);
    for (const blockedId of blockedIds) broadcast = broadcast.except("user:" + blockedId);
    broadcast.emit("message:new", payload);
  }
  await emitConversationUpdate(io, targetChat, payload, blockedIds);
  const recipients = await User.find({ _id: { $in: recipientIds }, deletedAt: null });
  const notificationRecipients = recipients.filter((recipient) => !activeMute(targetChat.settings.find((row) => String(row.user) === String(recipient._id))));
  await createNotificationsBatch({
    app: req.app,
    users: notificationRecipients,
    actor: req.auth.user,
    kind: "message",
    entityId: targetChat._id,
    dedupeKey: "message:" + forwarded._id,
    title: "A message was forwarded",
    body: req.auth.user.name + " forwarded a message to your conversation."
  });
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
  const chatId = objectId(req.params.id, "Chat id");
  const chat = await Chat.findById(chatId);
  if (!chat || !chat.group || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "GROUP_NOT_FOUND", message: "Group conversation not found." } });
  if (groupOwner(chat, req.auth.user._id)) return res.status(409).json({ error: { code: "OWNER_TRANSFER_REQUIRED", message: "Transfer group ownership before leaving." } });
  if (chat.participants.length <= 2) return res.status(409).json({ error: { code: "GROUP_TOO_SMALL", message: "This group cannot be left until another member is added." } });
  const isAdmin = groupAdmin(chat, req.auth.user._id);
  const roleFilter = isAdmin
    ? { admins: req.auth.user._id, $expr: { $and: [{ $gt: [{ $size: "$participants" }, 2] }, { $gt: [{ $size: "$admins" }, 1] }] } }
    : { admins: { $ne: req.auth.user._id }, $expr: { $gt: [{ $size: "$participants" }, 2] } };
  const updated = await Chat.findOneAndUpdate(
    { _id: chatId, group: true, participants: req.auth.user._id, owner: { $ne: req.auth.user._id }, ...roleFilter },
    { $pull: { participants: req.auth.user._id, admins: req.auth.user._id, settings: { user: req.auth.user._id } } },
    { returnDocument: "after", runValidators: true }
  );
  if (!updated) return res.status(409).json({ error: { code: isAdmin ? "GROUP_LAST_ADMIN" : "GROUP_CHANGED", message: isAdmin ? "Another administrator is required before you can leave." : "The group changed. Refresh and try again." } });
  const io = req.app.get("io");
  emitGroupUpdate(io, updated, "member-left", req.auth.user._id, req.auth.user._id, req.auth.user._id);
  io?.to("chat:" + chatId).emit("chat:member-left", { chat: chatId, userId: req.auth.user._id });
  await removeUserFromChatRoom(io, chatId, req.auth.user._id);
  res.json({ data: { chatId: updated._id, left: true } });
});

module.exports = router;
