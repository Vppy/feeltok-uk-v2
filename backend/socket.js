const jwt = require("jsonwebtoken");
const cookie = require("cookie");
const { jwtSecret } = require("./config/env");
const Session = require("../models/Session");
const User = require("../models/User");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const { filterReadBy, readableReceiptUsers, broadcastPresence, sendPresenceSnapshot, touchLastSeen } = require("./services/chat-privacy");
const { sendChatMessage } = require("./services/chat-messages");
const { markMessagesRead } = require("./services/read-receipts");
const { SocketRateLimiter, validateChatIdPayload, validateMessagePayload, validatePresencePayload, validateReadPayload, validateTypingPayload } = require("./services/socket-security");

function tokenFromSocket(socket) {
  const cookies = cookie.parse(socket.handshake.headers.cookie || "");
  return cookies.ft_session;
}

async function authenticateSocket(socket, next) {
  try {
    const token = tokenFromSocket(socket);
    const payload = jwt.verify(token, jwtSecret);
    const session = await Session.findOne({ _id: payload.sid, user: payload.sub, revokedAt: null, expiresAt: { $gt: new Date() } });
    const user = await User.findOne({ _id: payload.sub, deletedAt: null, deactivatedAt: null });
    if (!session || !user) throw new Error("Socket authentication failed.");
    session.lastActiveAt = new Date();
    await session.save();
    socket.data.user = user;
    socket.data.session = session;
    next();
  } catch (error) {
    next(new Error("UNAUTHORIZED"));
  }
}

function isMember(chat, userId) {
  return chat?.participants?.some((participant) => String(participant) === String(userId));
}

function messagePayload(message, readableIds = null) {
  const deleted = Boolean(message.deletedAt);
  const replyTo = message.replyTo?.deletedAt
    ? { _id: message.replyTo._id, sender: message.replyTo.sender, body: "This message was deleted.", deletedAt: message.replyTo.deletedAt }
    : message.replyTo;
  return { id: message._id, chat: message.chat, clientId: message.clientId, sender: message.sender, body: deleted ? "This message was deleted." : message.body, emotion: deleted ? null : message.emotion, attachment: deleted ? null : message.attachment, replyTo: deleted ? null : replyTo, forwardedFrom: deleted ? null : message.forwardedFrom, editedAt: message.editedAt, deletedAt: message.deletedAt, reactions: message.reactions || [], deliveredAt: message.deliveredAt, readBy: filterReadBy(message.readBy, readableIds), createdAt: message.createdAt };
}

async function privateInteractionAllowed(chat, user) {
  if (chat.group) return true;
  const otherId = chat.participants.find((id) => String(id) !== String(user._id));
  if (!otherId) return false;
  const [actor, other] = await Promise.all([
    User.findById(user._id).select("blockedUsers").lean(),
    User.findById(otherId).select("blockedUsers").lean()
  ]);
  const blockedByMe = (actor?.blockedUsers || []).some((id) => String(id) === String(otherId));
  const blockedByThem = (other?.blockedUsers || []).some((id) => String(id) === String(user._id));
  return Boolean(other) && !blockedByMe && !blockedByThem;
}

function attachSocket(io, app) {
  io.feeltokApp = app;
  const rateLimiter = new SocketRateLimiter();
  io.use(authenticateSocket);
  io.on("connection", (socket) => {
    const user = socket.data.user;
    const rateLimited = (event, callback) => {
      const result = rateLimiter.consume({ socketId: socket.id, userId: String(user._id), event });
      if (result.allowed) return false;
      if (typeof callback === "function") callback({ error: "RATE_LIMITED", retryAfterMs: result.retryAfterMs });
      return true;
    };
    socket.join("user:" + user._id);
    touchLastSeen(user._id).then(() => Promise.all([broadcastPresence(io, user._id), sendPresenceSnapshot(io, user._id)])).catch(() => {});
    socket.on("chat:join", async (chatId, callback = () => {}) => {
      callback = typeof callback === "function" ? callback : () => {};
      if (rateLimited("chat:join", callback)) return;
      try {
        const input = validateChatIdPayload({ chatId });
        const chat = await Chat.findOne({ _id: input.chatId, participants: user._id });
        if (!chat) return callback({ error: "CHAT_NOT_FOUND" });
        if (!(await privateInteractionAllowed(chat, user))) return callback({ error: "INTERACTION_NOT_ALLOWED" });
        socket.join("chat:" + chat._id);
        callback({ ok: true });
      } catch (error) { callback({ error: error.code === "VALIDATION_ERROR" ? "INVALID_PAYLOAD" : "CHAT_NOT_FOUND" }); }
    });
    socket.on("chat:leave", (chatId, callback = () => {}) => {
      callback = typeof callback === "function" ? callback : () => {};
      if (rateLimited("chat:leave", callback)) return;
      try {
        const input = validateChatIdPayload({ chatId });
        socket.leave("chat:" + input.chatId);
        callback({ ok: true });
      } catch { callback({ error: "INVALID_PAYLOAD" }); }
    });
    socket.on("message:send", async (input, callback = () => {}) => {
      callback = typeof callback === "function" ? callback : () => {};
      if (rateLimited("message:send", callback)) return;
      let validated;
      try {
        validated = validateMessagePayload(input);
        const chat = await Chat.findOne({ _id: validated.chatId, participants: user._id });
        if (!chat) return callback({ error: "MESSAGE_INVALID" });
        if (!(await privateInteractionAllowed(chat, user))) return callback({ error: "INTERACTION_NOT_ALLOWED" });
        const result = await sendChatMessage({ chat, user, input: validated, io, app: io.feeltokApp });
        callback({ data: result.payload, duplicate: result.duplicate });
      } catch (error) {
        if (error.code === 11000 && validated?.chatId && validated?.clientId) {
          try {
            const existingChat = await Chat.findOne({ _id: validated.chatId, participants: user._id }).select("participants").lean();
            const existing = await Message.findOne({ chat: validated.chatId, sender: user._id, clientId: validated.clientId }).populate("sender", "name avatarUrl");
            if (existing) return callback({ data: messagePayload(existing, await readableReceiptUsers(existingChat?.participants || [])), duplicate: true });
          } catch (recoveryError) {
            // Keep duplicate-recovery failures private; the client receives the generic failure below.
            if (recoveryError?.code === "DATABASE_UNAVAILABLE") console.warn(JSON.stringify({ level: "warn", event: "socket.duplicate_recovery_failed", socketId: socket.id, userId: String(user._id), code: recoveryError.code }));
          }
        }
        callback({ error: error.code === "VALIDATION_ERROR" ? "INVALID_PAYLOAD" : "MESSAGE_FAILED" });
      }
    });
    socket.on("typing", async (input = {}, callback = () => {}) => {
      callback = typeof callback === "function" ? callback : () => {};
      if (rateLimited("typing", callback)) return;
      try {
        const payload = validateTypingPayload(input);
        const chat = await Chat.findOne({ _id: payload.chatId, participants: user._id });
        if (chat && await privateInteractionAllowed(chat, user)) {
          socket.to("chat:" + chat._id).emit("typing", { chatId: chat._id, userId: user._id, typing: payload.typing });
          return callback({ ok: true });
        }
        callback({ error: "CHAT_NOT_FOUND" });
      } catch (error) { callback({ error: error.code === "VALIDATION_ERROR" ? "INVALID_PAYLOAD" : "CHAT_NOT_FOUND" }); }
    });
    socket.on("presence", async (input = {}, callback = () => {}) => {
      callback = typeof callback === "function" ? callback : () => {};
      if (rateLimited("presence", callback)) return;
      try {
        validatePresencePayload(input);
        await touchLastSeen(user._id);
        await broadcastPresence(io, user._id);
        await sendPresenceSnapshot(io, user._id);
        callback({ ok: true });
      } catch (error) { callback({ error: error.code === "VALIDATION_ERROR" ? "INVALID_PAYLOAD" : "PRESENCE_FAILED" }); }
    });
    socket.on("disconnect", async () => {
      rateLimiter.clear(socket.id);
      try {
        await touchLastSeen(user._id, { force: true });
        await broadcastPresence(io, user._id);
      } catch (error) {
        // Disconnect cleanup must not throw into Socket.IO's event loop.
        if (error?.code === "DATABASE_UNAVAILABLE") console.warn(JSON.stringify({ level: "warn", event: "socket.presence_cleanup_failed", socketId: socket.id, userId: String(user._id), code: error.code }));
      }
    });
    socket.on("message:read", async (input = {}, callback = () => {}) => {
      callback = typeof callback === "function" ? callback : () => {};
      if (rateLimited("message:read", callback)) return;
      try {
        const payload = validateReadPayload(input);
        const currentUser = await User.findById(user._id).select("privacy blockedUsers").lean();
        const exposeReceipt = currentUser?.privacy?.readReceipts !== false;
        const chat = await Chat.findOne({ _id: payload.chatId, participants: user._id });
        if (chat && await privateInteractionAllowed(chat, user)) {
          const updatedIds = await markMessagesRead({ chatId: chat._id, userId: user._id, messageIds: payload.messageIds });
          if (exposeReceipt && updatedIds.length) socket.to("chat:" + chat._id).emit("message:read", { chat: chat._id, userId: user._id, messageIds: updatedIds });
          return callback({ ok: true, messageIds: updatedIds });
        }
        callback({ error: "CHAT_NOT_FOUND" });
      } catch (error) { callback({ error: error.code === "VALIDATION_ERROR" ? "INVALID_PAYLOAD" : "READ_FAILED" }); }
    });
  });
}

module.exports = { attachSocket };
