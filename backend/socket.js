const jwt = require("jsonwebtoken");
const cookie = require("cookie");
const { jwtSecret } = require("./config/env");
const Session = require("../models/Session");
const User = require("../models/User");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const Friendship = require("../models/Friendship");
const { createNotification } = require("./services/notifications");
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
        socket.join("chat:" + chat._id);
        callback({ ok: true });
      } catch { callback({ error: "CHAT_NOT_FOUND" }); }
    });
    socket.on("message:send", async (input, callback = () => {}) => {
      callback = typeof callback === "function" ? callback : () => {};
      try {
        const chat = await Chat.findOne({ _id: input?.chatId, participants: user._id });
        const body = typeof input?.body === "string" ? input.body.trim() : "";
        if (!chat || !body || body.length > 4000) return callback({ error: "MESSAGE_INVALID" });
        const message = await Message.create({ chat: chat._id, sender: user._id, clientId: String(input.clientId || Date.now()), body, emotion: EMOTION_KEYS[input.emotion] || input.emotion || null, attachment: input.attachment, deliveredAt: new Date() });
        chat.lastMessageAt = new Date();
        await chat.save();
        const populated = await Message.findById(message._id).populate("sender", "name avatarUrl");
        const payload = { id: populated._id, chat: populated.chat, clientId: populated.clientId, sender: populated.sender, body: populated.body, emotion: populated.emotion, attachment: populated.attachment, createdAt: populated.createdAt };
        io.to("chat:" + chat._id).emit("message:new", payload);
        const recipients = await User.find({ _id: { $in: chat.participants, $ne: user._id }, deletedAt: null });
        for (const recipient of recipients) await createNotification({ app: io.feeltokApp, user: recipient, actor: user, kind: "message", entityId: chat._id, title: "New message", body: user.name + " sent you a message." });
        callback({ data: payload });
      } catch (error) {
        callback({ error: "MESSAGE_FAILED" });
      }
    });
    socket.on("typing", async (input = {}) => {
      if (!input.chatId) return;
      try {
        const chat = await Chat.findOne({ _id: input.chatId, participants: user._id });
        if (chat) socket.to("chat:" + chat._id).emit("typing", { chatId: chat._id, userId: user._id, typing: Boolean(input.typing) });
      } catch {}
    });
    socket.on("presence", async (input = {}) => {
      if (user.privacy?.onlineStatus === false) return;
      try {
        const friendships = await Friendship.find({ status: "accepted", $or: [{ userA: user._id }, { userB: user._id }] }).lean();
        const friendIds = friendships.map((friendship) => String(friendship.userA) === String(user._id) ? friendship.userB : friendship.userA);
        const recipients = await User.find({ _id: { $in: friendIds }, deletedAt: null, deactivatedAt: null, "privacy.onlineStatus": { $ne: false }, blockedUsers: { $ne: user._id } }).select("_id").lean();
        for (const recipient of recipients) io.to("user:" + recipient._id).emit("presence", { userId: user._id, online: Boolean(input.online ?? true) });
      } catch {}
    });
    socket.on("message:read", async (input = {}) => {
      if (!input.chatId || user.privacy?.readReceipts === false) return;
      try {
        const chat = await Chat.findOne({ _id: input.chatId, participants: user._id });
        if (chat) socket.to("chat:" + chat._id).emit("message:read", { ...input, chat: chat._id, userId: user._id });
      } catch {}
    });
  });
}

module.exports = { attachSocket };
