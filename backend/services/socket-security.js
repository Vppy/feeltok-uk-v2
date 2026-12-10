const mongoose = require("mongoose");
const { validationError, plainObject, requireString } = require("../middleware/validation");

const SOCKET_EVENT_LIMITS = {
  "message:send": { windowMs: 60_000, socketLimit: 30, userLimit: 60 },
  typing: { windowMs: 10_000, socketLimit: 60, userLimit: 120 },
  presence: { windowMs: 60_000, socketLimit: 10, userLimit: 20 },
  "message:read": { windowMs: 60_000, socketLimit: 30, userLimit: 60 },
  "chat:join": { windowMs: 60_000, socketLimit: 60, userLimit: 120 },
  "chat:leave": { windowMs: 60_000, socketLimit: 60, userLimit: 120 }
};

class SocketRateLimiter {
  constructor(now = () => Date.now()) {
    this.now = now;
    this.buckets = new Map();
  }

  consume({ socketId, userId, event }) {
    const limits = SOCKET_EVENT_LIMITS[event];
    if (!limits || !socketId || !userId) return { allowed: true, retryAfterMs: 0 };
    const now = this.now();
    if (this.buckets.size > 10_000) {
      for (const [key, state] of this.buckets) {
        if (now - state.startedAt >= limits.windowMs) this.buckets.delete(key);
      }
    }
    const entries = [
      [`socket:${socketId}:${event}`, limits.socketLimit],
      [`user:${userId}:${event}`, limits.userLimit]
    ];
    const states = entries.map(([key, limit]) => {
      const current = this.buckets.get(key);
      if (!current || now - current.startedAt >= limits.windowMs) return { key, limit, startedAt: now, count: 0 };
      return { key, limit, startedAt: current.startedAt, count: current.count };
    });
    const blocked = states.find((state) => state.count >= state.limit);
    if (blocked) return { allowed: false, retryAfterMs: Math.max(1, limits.windowMs - (now - blocked.startedAt)) };
    states.forEach((state) => this.buckets.set(state.key, { startedAt: state.startedAt, count: state.count + 1 }));
    return { allowed: true, retryAfterMs: 0 };
  }

  clear(socketId) {
    for (const key of this.buckets.keys()) {
      if (key.startsWith(`socket:${socketId}:`)) this.buckets.delete(key);
    }
  }
}

function socketObject(value, field) {
  const result = plainObject(value || {}, field);
  if (Object.keys(result).length > 20) throw validationError(field + " contains too many fields.");
  return result;
}

function socketId(value, field) {
  if (!mongoose.isValidObjectId(value)) throw validationError(field + " is invalid.");
  return String(value);
}

function validateChatIdPayload(input, field = "Chat id") {
  const body = socketObject(input, "Socket payload");
  return { ...body, chatId: socketId(body.chatId, field) };
}

function validateMessagePayload(input) {
  const body = socketObject(input, "Message payload");
  const result = {
    ...body,
    chatId: socketId(body.chatId, "Chat id"),
    clientId: requireString(body.clientId, "Client id", { max: 100 }),
    body: requireString(body.body, "Message", { max: 4000 })
  };
  if (body.replyTo !== undefined && body.replyTo !== null) result.replyTo = socketId(body.replyTo, "Reply message id");
  if (body.emotion !== undefined && body.emotion !== null) result.emotion = requireString(body.emotion, "Emotion", { max: 40 });
  if (body.attachment !== undefined && body.attachment !== null) {
    const attachment = socketObject(body.attachment, "Attachment");
    result.attachment = { ...attachment, url: requireString(attachment.url, "Attachment url", { max: 2048 }) };
  }
  return result;
}

function validateTypingPayload(input) {
  const body = validateChatIdPayload(input);
  if (typeof body.typing !== "boolean") throw validationError("Typing state must be true or false.");
  return body;
}

function validatePresencePayload(input) {
  const body = socketObject(input, "Presence payload");
  if (body.online !== undefined && typeof body.online !== "boolean") throw validationError("Presence state must be true or false.");
  return body;
}

function validateReadPayload(input) {
  const body = socketObject(input, "Read receipt payload");
  const messageIds = body.messageIds === undefined ? [] : body.messageIds;
  if (!Array.isArray(messageIds) || messageIds.length > 100) throw validationError("Read receipt message ids are invalid.");
  const uniqueIds = [...new Set(messageIds.map((id) => socketId(id, "Message id")))];
  return { ...body, chatId: socketId(body.chatId, "Chat id"), messageIds: uniqueIds };
}

module.exports = {
  SOCKET_EVENT_LIMITS,
  SocketRateLimiter,
  validateChatIdPayload,
  validateMessagePayload,
  validatePresencePayload,
  validateReadPayload,
  validateTypingPayload
};
