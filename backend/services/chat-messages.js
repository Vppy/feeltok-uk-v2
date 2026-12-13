const Message = require("../../models/Message");
const User = require("../../models/User");
const { objectId, requireString } = require("../middleware/validation");
const { createNotificationsBatch } = require("./notifications");
const { assertOwnedAttachment } = require("./image-storage");
const { blockedPairIds, filterReadBy, hasOnlineSockets, readableReceiptUsers } = require("./chat-privacy");

const EMOTION_KEYS = { love: "Love", gratitude: "Gratitude", apology: "Apology", appreciation: "Appreciation", mindfulness: "Mindfulness", thanks: "Thank You" };

function safeReplyTo(replyTo) {
  if (!replyTo?.deletedAt) return replyTo;
  return { _id: replyTo._id, sender: replyTo.sender, body: "This message was deleted.", deletedAt: replyTo.deletedAt };
}

function messagePayload(message, _pin = null, readableIds = null, hiddenSenderIds = new Set()) {
  const replyTo = safeReplyTo(message.replyTo);
  const visibleReplyTo = replyTo && hiddenSenderIds.has(String(replyTo.sender?._id || replyTo.sender)) ? null : replyTo;
  return {
    id: message._id,
    chat: message.chat,
    clientId: message.clientId,
    sender: message.sender,
    body: message.deletedAt ? "This message was deleted." : message.body,
    emotion: message.deletedAt ? null : message.emotion,
    attachment: message.deletedAt ? null : message.attachment,
    replyTo: message.deletedAt ? null : visibleReplyTo,
    forwardedFrom: message.deletedAt ? null : message.forwardedFrom,
    editedAt: message.editedAt,
    deletedAt: message.deletedAt,
    reactions: message.reactions || [],
    deliveredAt: message.deliveredAt,
    readBy: filterReadBy(message.readBy, readableIds),
    createdAt: message.createdAt
  };
}

function populateMessage(query) {
  return query
    .populate("sender", "name avatarUrl")
    .populate({ path: "replyTo", select: "body sender deletedAt", populate: { path: "sender", select: "name avatarUrl" } });
}

function activeMute(settings, now = new Date()) {
  if (!settings?.muted) return false;
  return !settings.mutedUntil || new Date(settings.mutedUntil) > now;
}

async function emitConversationUpdate(io, chat, message, excludedIds = new Set()) {
  if (!io || !chat?.participants?.length || !message) return;

  const readableIds = await readableReceiptUsers(chat.participants);
  const participantIds = chat.participants.map(
    (userId) => userId?._id || userId
  );
  await Promise.all(participantIds.map(async (userId) => {
    const id = String(userId);
    if (excludedIds.has(id)) return;
    const hiddenIds = chat.group ? await blockedPairIds(userId, participantIds) : new Set();
    const senderId = String(message.sender?._id || message.sender?.id || message.sender);
    if (hiddenIds.has(senderId)) return;
    const safeMessage = {
      ...message,
      replyTo: message.replyTo && hiddenIds.has(String(message.replyTo.sender?._id || message.replyTo.sender)) ? null : message.replyTo,
      readBy: filterReadBy(message.readBy, readableIds)
    };
    const unreadQuery = { chat: chat._id, deletedAt: null, sender: { $ne: userId }, "readBy.user": { $ne: userId } };
    if (hiddenIds.size) unreadQuery.sender.$nin = [...hiddenIds];
    const unreadCount = await Message.countDocuments(unreadQuery);
    io.to("user:" + id).emit("conversation:updated", {
      chat: chat._id,
      chatId: chat._id,
      message: safeMessage,
      lastMessage: safeMessage,
      lastMessageAt: safeMessage.createdAt,
      unreadCount
    });
  }));
}

async function emitVisibleMessage(io, chat, message, excludedIds = new Set()) {
  if (!io || !chat?.participants?.length || !message) return;
  const readableIds = await readableReceiptUsers(chat.participants);
  const participantIds = chat.participants.map((userId) => userId?._id || userId);
  await Promise.all(participantIds.map(async (userId) => {
    const id = String(userId);
    if (excludedIds.has(id)) return;
    const hiddenIds = chat.group ? await blockedPairIds(userId, participantIds) : new Set();
    const senderId = String(message.sender?._id || message.sender?.id || message.sender);
    if (hiddenIds.has(senderId)) return;
    io.to("user:" + id).emit("message:new", messagePayload(message, null, readableIds, hiddenIds));
  }));
}

async function findExistingMessage(chatId, userId, clientId) {
  return populateMessage(Message.findOne({ chat: chatId, sender: userId, clientId }));
}

/**
 * The REST and Socket.IO transports use this same idempotent write path. The
 * caller has already checked that the user belongs to the conversation and
 * can interact with it.
 */
async function sendChatMessage({ chat, user, input = {}, io, app }) {
  const clientId = requireString(input.clientId, "Client id", { max: 100 });
  const readableIds = await readableReceiptUsers(chat.participants);
  const existing = await findExistingMessage(chat._id, user._id, clientId);
  if (existing) return { payload: messagePayload(existing, null, readableIds), duplicate: true };

  const body = requireString(input.body, "Message", { max: 4000 });
  const attachment = input.attachment ? await assertOwnedAttachment({ url: input.attachment.url, userId: user._id, purpose: "message" }) : undefined;
  const replyTo = input.replyTo ? objectId(input.replyTo, "Reply message id") : null;
  if (replyTo && !(await Message.exists({ _id: replyTo, chat: chat._id, deletedAt: null }))) {
    const error = new Error("The message being replied to was not found in this conversation.");
    error.statusCode = 422;
    error.code = "VALIDATION_ERROR";
    throw error;
  }

  let message;
  try {
    message = await Message.create({
      chat: chat._id,
      sender: user._id,
      clientId,
      body,
      emotion: EMOTION_KEYS[input.emotion] || input.emotion || null,
      attachment,
      replyTo
    });
  } catch (error) {
    // The unique compound index makes retries safe even when two transports
    // race before either one can see the first write.
    if (error.code === 11000) {
      const raced = await findExistingMessage(chat._id, user._id, clientId);
      if (raced) return { payload: messagePayload(raced, null, readableIds), duplicate: true };
    }
    throw error;
  }

  const blockedIds = await blockedPairIds(user._id, chat.participants);
  const recipientIds = chat.participants
    .map((participant) => String(participant?._id || participant))
    .filter((id) => id !== String(user._id) && !blockedIds.has(id));
  // "Delivered" means a recipient has an active connection anywhere, not that
  // somebody happened to have this conversation open.
  if (recipientIds.length && (await hasOnlineSockets(io, recipientIds)).size > 0) {
    message.deliveredAt = new Date();
    await message.save();
  }
  chat.lastMessageAt = message.createdAt || new Date();
  await chat.save();

  const populated = await populateMessage(Message.findById(message._id));
  const payload = messagePayload(populated, null, readableIds);
  await emitVisibleMessage(io, chat, populated, blockedIds);
  await emitConversationUpdate(io, chat, payload, blockedIds);

  const recipients = await User.find({
    _id: { $in: recipientIds },
    deletedAt: null
  });
  const notificationRecipients = recipients.filter((recipient) => {
    const settings = chat.settings.find(
      (row) => String(row.user) === String(recipient._id)
    );

    return !activeMute(settings);
  });

  try {
    await createNotificationsBatch({
      app,
      users: notificationRecipients,
      actor: user,
      kind: "message",
      entityId: chat._id,
      dedupeKey: "message:" + message._id,
      title: "New message",
      body: user.name + " sent you a message."
    });
  } catch (error) {
    const code = typeof error?.code === "string" && /^[A-Z0-9_]{1,60}$/.test(error.code)
      ? error.code
      : "NOTIFICATION_FAILED";
    console.warn(JSON.stringify({
      level: "warn",
      event: "chat.message_notification_failed",
      code
    }));
  }
  return { payload, duplicate: false };
}

async function removeUserFromChatRoom(io, chatId, userId) {
  if (!io) return;
  const sockets = await io.in("user:" + userId).fetchSockets();
  await Promise.all(sockets.map((socket) => socket.leave("chat:" + chatId)));
}

module.exports = { emitConversationUpdate, messagePayload, removeUserFromChatRoom, sendChatMessage };
