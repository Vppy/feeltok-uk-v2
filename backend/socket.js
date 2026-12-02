const jwt = require("jsonwebtoken");
const cookie = require("cookie");
const { jwtSecret } = require("./config/env");
const Session = require("../models/Session");
const User = require("../models/User");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const Friendship = require("../models/Friendship");
const { createNotification } = require("./services/notifications");
const { requireString } = require("./middleware/validation");
const { assertOwnedAttachment } = require("./services/image-storage");
const EMOTION_KEYS = { love: "Love", gratitude: "Gratitude", apology: "Apology", appreciation: "Appreciation", mindfulness: "Mindfulness", thanks: "Thank You" };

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

function messagePayload(message) {
  return { id: message._id, chat: message.chat, clientId: message.clientId, sender: message.sender, body: message.deletedAt ? "This message was deleted." : message.body, emotion: message.emotion, attachment: message.deletedAt ? null : message.attachment, replyTo: message.replyTo, forwardedFrom: message.forwardedFrom, editedAt: message.editedAt, deletedAt: message.deletedAt, reactions: message.reactions || [], deliveredAt: message.deliveredAt, readBy: message.readBy, createdAt: message.createdAt };
}

function activeMute(settings, now = new Date()) {
  if (!settings?.muted) return false;
  return !settings.mutedUntil || new Date(settings.mutedUntil) > now;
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
  io.use(authenticateSocket);
  io.on("connection", (socket) => {
    const user = socket.data.user;
    socket.join("user:" + user._id);
    socket.on("chat:join", async (chatId, callback = () => {}) => {
      callback = typeof callback === "function" ? callback : () => {};
      try {
        const chat = await Chat.findOne({ _id: chatId, participants: user._id });
        if (!chat) return callback({ error: "CHAT_NOT_FOUND" });
        if (!(await privateInteractionAllowed(chat, user))) return callback({ error: "INTERACTION_NOT_ALLOWED" });
        socket.join("chat:" + chat._id);
        callback({ ok: true });
      } catch { callback({ error: "CHAT_NOT_FOUND" }); }
    });
    socket.on("chat:leave", (chatId) => {
      if (typeof chatId === "string") socket.leave("chat:" + chatId);
    });
    socket.on("message:send", async (input, callback = () => {}) => {
      callback = typeof callback === "function" ? callback : () => {};
      try {
        const chat = await Chat.findOne({ _id: input?.chatId, participants: user._id });
        if (!chat) return callback({ error: "MESSAGE_INVALID" });
        if (!(await privateInteractionAllowed(chat, user))) return callback({ error: "INTERACTION_NOT_ALLOWED" });
        const body = requireString(input?.body, "Message", { max: 4000 });
        const clientId = requireString(String(input.clientId || Date.now()), "Client id", { max: 100 });
        const existing = await Message.findOne({ chat: chat._id, sender: user._id, clientId }).populate("sender", "name avatarUrl");
        if (existing) return callback({ data: messagePayload(existing), duplicate: true });
        const attachment = input.attachment ? await assertOwnedAttachment({ url: input.attachment.url, userId: user._id, purpose: "message" }) : undefined;
        const message = await Message.create({ chat: chat._id, sender: user._id, clientId, body, emotion: EMOTION_KEYS[input.emotion] || input.emotion || null, attachment });
        const roomSockets = await io.in("chat:" + chat._id).fetchSockets();
        if (roomSockets.some((roomSocket) => String(roomSocket.data?.user?._id || roomSocket.data?.user?.id) !== String(user._id))) { message.deliveredAt = new Date(); await message.save(); }
        chat.lastMessageAt = new Date();
        await chat.save();
        const populated = await Message.findById(message._id).populate("sender", "name avatarUrl");
        const payload = messagePayload(populated);
        io.to("chat:" + chat._id).emit("message:new", payload);
        const recipients = await User.find({ _id: { $in: chat.participants, $ne: user._id }, deletedAt: null });
        for (const recipient of recipients) {
          const settings = chat.settings.find((row) => String(row.user) === String(recipient._id));
          if (!activeMute(settings)) await createNotification({ app: io.feeltokApp, user: recipient, actor: user, kind: "message", entityId: chat._id, title: "New message", body: user.name + " sent you a message." });
        }
        callback({ data: payload });
      } catch (error) {
        if (error.code === 11000 && input?.chatId && input?.clientId) {
          try {
            const existing = await Message.findOne({ chat: input.chatId, sender: user._id, clientId: String(input.clientId) }).populate("sender", "name avatarUrl");
            if (existing) return callback({ data: messagePayload(existing), duplicate: true });
          } catch {}
        }
        callback({ error: "MESSAGE_FAILED" });
      }
    });
    socket.on("typing", async (input = {}) => {
      if (!input.chatId) return;
      try {
        const chat = await Chat.findOne({ _id: input.chatId, participants: user._id });
        if (chat && await privateInteractionAllowed(chat, user)) socket.to("chat:" + chat._id).emit("typing", { chatId: chat._id, userId: user._id, typing: Boolean(input.typing) });
      } catch {}
    });
    socket.on("presence", async (input = {}) => {
      if (user.privacy?.onlineStatus === false) return;
      try {
        const friendships = await Friendship.find({ status: "accepted", $or: [{ userA: user._id }, { userB: user._id }] }).lean();
        const friendIds = friendships.map((friendship) => String(friendship.userA) === String(user._id) ? friendship.userB : friendship.userA);
        const recipients = await User.find({ _id: { $in: friendIds, $nin: user.blockedUsers || [] }, deletedAt: null, deactivatedAt: null, "privacy.onlineStatus": { $ne: false }, blockedUsers: { $ne: user._id } }).select("_id").lean();
        for (const recipient of recipients) io.to("user:" + recipient._id).emit("presence", { userId: user._id, online: Boolean(input.online ?? true) });
      } catch {}
    });
    socket.on("disconnect", async () => {
      if (user.privacy?.onlineStatus === false) return;
      try {
        const remaining = await io.in("user:" + user._id).fetchSockets();
        const online = remaining.length > 0;
        const friendships = await Friendship.find({ status: "accepted", $or: [{ userA: user._id }, { userB: user._id }] }).lean();
        const friendIds = friendships.map((friendship) => String(friendship.userA) === String(user._id) ? friendship.userB : friendship.userA);
        const recipients = await User.find({ _id: { $in: friendIds, $nin: user.blockedUsers || [] }, deletedAt: null, deactivatedAt: null, "privacy.onlineStatus": { $ne: false }, blockedUsers: { $ne: user._id } }).select("_id").lean();
        for (const recipient of recipients) io.to("user:" + recipient._id).emit("presence", { userId: user._id, online });
      } catch {}
    });
    socket.on("message:read", async (input = {}) => {
      if (!input.chatId || user.privacy?.readReceipts === false) return;
      try {
        const chat = await Chat.findOne({ _id: input.chatId, participants: user._id });
        if (chat && await privateInteractionAllowed(chat, user)) {
          const ids = Array.isArray(input.messageIds) ? input.messageIds : [];
          if (ids.length) {
            const unread = await Message.find({ _id: { $in: ids }, chat: chat._id, sender: { $ne: user._id }, "readBy.user": { $ne: user._id } }).select("_id").lean();
            if (unread.length) await Message.updateMany({ _id: { $in: unread.map((row) => row._id) } }, { $push: { readBy: { user: user._id, readAt: new Date() } } });
          }
          socket.to("chat:" + chat._id).emit("message:read", { chat: chat._id, userId: user._id, messageIds: ids });
        }
      } catch {}
    });
  });
}

module.exports = { attachSocket };
