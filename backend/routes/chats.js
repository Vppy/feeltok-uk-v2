const express = require("express");
const Chat = require("../../models/Chat");
const Message = require("../../models/Message");
const User = require("../../models/User");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { objectId, pagination, requireString, validationError, dateValue, plainObject } = require("../middleware/validation");
const { canInteract } = require("../services/privacy");
const { createNotification } = require("../services/notifications");

const router = express.Router();
const EMOTION_KEYS = { love: "Love", gratitude: "Gratitude", apology: "Apology", appreciation: "Appreciation", mindfulness: "Mindfulness", thanks: "Thank You" };

function participant(chat, userId) {
  return chat.participants.some((id) => String(id._id || id) === String(userId));
}

function messagePayload(message) {
  return { id: message._id, chat: message.chat, clientId: message.clientId, sender: message.sender, body: message.body, emotion: message.emotion, attachment: message.attachment, deliveredAt: message.deliveredAt, readBy: message.readBy, createdAt: message.createdAt };
}

router.use(requireDatabase, authenticate);

router.get("/", async (req, res) => {
  const chats = await Chat.find({ participants: req.auth.user._id }).sort({ lastMessageAt: -1, updatedAt: -1 }).populate("participants", "name avatarUrl status").lean();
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

router.get("/:id/messages", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  const { limit, cursor } = pagination(req.query);
  const query = { chat: chat._id };
  if (cursor) query.createdAt = { $lt: dateValue(cursor, "Cursor") };
  const rows = await Message.find(query).sort({ createdAt: -1 }).limit(limit + 1).populate("sender", "name avatarUrl").lean();
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  res.json({ data: { items: items.reverse().map(messagePayload), nextCursor: hasMore ? rows[limit - 1].createdAt.toISOString() : null } });
});

router.post("/:id/messages", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  const message = await Message.create({ chat: chat._id, sender: req.auth.user._id, clientId: requireString(req.body.clientId || String(Date.now()), "Client id", { max: 100 }), body: requireString(req.body.body, "Message", { max: 4000 }), emotion: EMOTION_KEYS[req.body.emotion] || req.body.emotion || null, attachment: req.body.attachment, deliveredAt: new Date() });
  chat.lastMessageAt = new Date();
  await chat.save();
  const populated = await Message.findById(message._id).populate("sender", "name avatarUrl");
  const recipients = await User.find({ _id: { $in: chat.participants, $ne: req.auth.user._id }, deletedAt: null });
  for (const recipient of recipients) await createNotification({ app: req.app, user: recipient, actor: req.auth.user, kind: "message", entityId: chat._id, title: "New message", body: req.auth.user.name + " sent you a message." });
  req.app.get("io")?.to("chat:" + chat._id).emit("message:new", messagePayload(populated));
  res.status(201).json({ data: messagePayload(populated) });
});

router.post("/:id/read", async (req, res) => {
  const chat = await Chat.findById(objectId(req.params.id, "Chat id"));
  if (!chat || !participant(chat, req.auth.user._id)) return res.status(404).json({ error: { code: "CHAT_NOT_FOUND", message: "Chat not found." } });
  const ids = Array.isArray(req.body.messageIds) ? req.body.messageIds.map((id) => objectId(id, "Message id")) : [];
  if (ids.length) await Message.updateMany({ _id: { $in: ids }, chat: chat._id }, { $addToSet: { readBy: { user: req.auth.user._id, readAt: new Date() } } });
  req.app.get("io")?.to("chat:" + chat._id).emit("message:read", { chat: chat._id, userId: req.auth.user._id, messageIds: ids });
  res.json({ data: { ok: true } });
});

module.exports = router;
