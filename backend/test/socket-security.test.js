const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const { SocketRateLimiter, validateMessagePayload, validateReadPayload, validateTypingPayload } = require("../services/socket-security");
const { markMessagesRead, unreadMessageQuery } = require("../services/read-receipts");
const { EDIT_WINDOW_MS, canEditActivity } = require("../services/activity-policy");
const { originAllowed } = require("../services/socket-origin");

test("Socket.IO accepts configured browser origins and rejects untrusted origins", () => {
  const allowed = ["http://localhost:3000", "https://feeltok.example"];
  assert.equal(originAllowed("http://localhost:3000", allowed), true);
  assert.equal(originAllowed("https://feeltok.example/", allowed), true);
  assert.equal(originAllowed("https://evil.example", allowed), false);
  assert.equal(originAllowed(undefined, allowed), true);
});

test("Socket.IO limits apply independently per socket and per user", () => {
  let now = 1_000;
  const limiter = new SocketRateLimiter(() => now);
  for (let count = 0; count < 30; count += 1) assert.equal(limiter.consume({ socketId: "socket-a", userId: "user-a", event: "message:send" }).allowed, true);
  assert.equal(limiter.consume({ socketId: "socket-a", userId: "user-a", event: "message:send" }).allowed, false);
  assert.equal(limiter.consume({ socketId: "socket-b", userId: "user-a", event: "message:send" }).allowed, true);
  for (let count = 0; count < 29; count += 1) limiter.consume({ socketId: "socket-b", userId: "user-a", event: "message:send" });
  assert.equal(limiter.consume({ socketId: "socket-b", userId: "user-a", event: "message:send" }).allowed, false);
  now += 60_001;
  assert.equal(limiter.consume({ socketId: "socket-a", userId: "user-a", event: "message:send" }).allowed, true);
});

test("socket payload validation rejects malformed message, typing and read events", () => {
  const chatId = new mongoose.Types.ObjectId().toString();
  const messageId = new mongoose.Types.ObjectId().toString();
  assert.equal(validateMessagePayload({ chatId, clientId: "client-1", body: "Hello" }).chatId, chatId);
  assert.throws(() => validateMessagePayload({ chatId, clientId: "client-1", body: "" }), /Message is required/);
  assert.throws(() => validateMessagePayload({ chatId, clientId: "client-1", body: "x", replyTo: "not-an-id" }), /Reply message id is invalid/);
  assert.equal(validateTypingPayload({ chatId, typing: false }).typing, false);
  assert.throws(() => validateTypingPayload({ chatId, typing: "false" }), /Typing state/);
  assert.equal(validateReadPayload({ chatId, messageIds: [messageId, messageId] }).messageIds.length, 1);
  assert.throws(() => validateReadPayload({ chatId, messageIds: Array.from({ length: 101 }, () => messageId) }), /message ids/);
});

test("read receipts are scoped to the conversation and broadcast only updated ids", async () => {
  const chatId = new mongoose.Types.ObjectId();
  const otherChatId = new mongoose.Types.ObjectId();
  const reader = new mongoose.Types.ObjectId();
  const inChat = new mongoose.Types.ObjectId();
  const outsideChat = new mongoose.Types.ObjectId();
  let findQuery;
  let updateQuery;
  const MessageModel = {
    find(query) {
      findQuery = query;
      return {
        select() { return this; },
        lean: async () => [
          { _id: inChat, chat: chatId },
          { _id: outsideChat, chat: otherChatId }
        ].filter((row) => String(row.chat) === String(query.chat) && query._id.$in.some((id) => String(id) === String(row._id)))
      };
    },
    updateMany(query) {
      updateQuery = query;
      return Promise.resolve({ modifiedCount: 1 });
    }
  };
  const updated = await markMessagesRead({ chatId, userId: reader, messageIds: [inChat, outsideChat], MessageModel });
  assert.deepEqual(updated.map(String), [String(inChat)]);
  assert.equal(String(findQuery.chat), String(chatId));
  assert.equal(String(updateQuery.chat), String(chatId));
  assert.deepEqual(unreadMessageQuery({ chatId, userId: reader, messageIds: [inChat] })._id.$in, [inChat]);
});

test("timeline editing is limited to the sender and documented fifteen-minute window", () => {
  const now = Date.now();
  const sender = new mongoose.Types.ObjectId();
  const other = new mongoose.Types.ObjectId();
  assert.equal(canEditActivity({ sender, createdAt: new Date(now - EDIT_WINDOW_MS + 1) }, sender, now), true);
  assert.equal(canEditActivity({ sender, createdAt: new Date(now - EDIT_WINDOW_MS - 1) }, sender, now), false);
  assert.equal(canEditActivity({ sender, createdAt: new Date(now) }, other, now), false);
});
