const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Chat = require("../../models/Chat");
const Message = require("../../models/Message");
const Activity = require("../../models/Activity");
const { messagePayload, removeUserFromChatRoom } = require("../services/chat-messages");
const { friendRequestState, preferenceForKind } = require("../services/notifications");

test("direct-chat identity is protected by a canonical unique key", () => {
  const directIndex = Chat.schema.indexes().find(([fields, options]) => fields.directKey === 1 && options.unique);
  assert.ok(directIndex, "Chat must have a unique directKey index");
  assert.deepEqual(directIndex[1].partialFilterExpression, { directKey: { $type: "string" } });
  assert.equal(new Chat({ participants: [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()] }).directKey, undefined);
});

test("conversation and timeline query paths have targeted compound indexes", () => {
  assert.ok(Chat.schema.indexes().some(([fields]) => fields.participants === 1 && fields.lastMessageAt === -1 && fields.updatedAt === -1 && fields._id === -1));
  assert.ok(Message.schema.indexes().some(([fields]) => fields.chat === 1 && fields.sender === 1 && fields["readBy.user"] === 1));
  assert.ok(Activity.schema.indexes().some(([fields]) => fields.sender === 1 && fields.deletedAt === 1 && fields.createdAt === -1));
  assert.ok(Activity.schema.indexes().some(([fields]) => fields.recipient === 1 && fields.deletedAt === 1 && fields.createdAt === -1));
});

test("chat message payload retains reply and delivery/read state", () => {
  const sender = new mongoose.Types.ObjectId();
  const chat = new mongoose.Types.ObjectId();
  const message = {
    _id: new mongoose.Types.ObjectId(),
    chat,
    clientId: "client-1",
    sender,
    body: "A reply",
    replyTo: { _id: new mongoose.Types.ObjectId(), body: "Earlier note" },
    deliveredAt: new Date(),
    readBy: [{ user: sender, readAt: new Date() }],
    createdAt: new Date()
  };
  const payload = messagePayload(message);
  assert.equal(payload.clientId, "client-1");
  assert.equal(payload.replyTo.body, "Earlier note");
  assert.ok(payload.deliveredAt);
  assert.equal(payload.readBy.length, 1);
});

test("leaving a group removes every active socket for that user from its room", async () => {
  const left = [];
  const sockets = [
    { leave: async (room) => left.push(["first", room]) },
    { leave: async (room) => left.push(["second", room]) }
  ];
  const io = { in: (room) => ({ fetchSockets: async () => room === "user:user-1" ? sockets : [] }) };
  await removeUserFromChatRoom(io, "chat-1", "user-1");
  assert.deepEqual(left, [["first", "chat:chat-1"], ["second", "chat:chat-1"]]);
});

test("friend request notification actions follow the current recipient-scoped friendship state", () => {
  const viewer = new mongoose.Types.ObjectId();
  const requester = new mongoose.Types.ObjectId();
  const friendshipId = new mongoose.Types.ObjectId();
  const base = { kind: "invite", user: viewer, entityId: friendshipId, metadata: { requestVersion: 2 }, createdAt: new Date("2026-12-06T10:00:00Z") };
  const friendship = { _id: friendshipId, userA: viewer, userB: requester, requestedBy: requester, status: "pending", requestVersion: 2, updatedAt: new Date("2026-12-06T10:00:00Z") };

  assert.deepEqual(friendRequestState(base, viewer, friendship), { status: "pending-incoming", canRespond: true });
  assert.deepEqual(friendRequestState({ ...base, user: requester, metadata: { requestVersion: 2 } }, requester, friendship), { status: "pending-outgoing", canRespond: false });
  assert.deepEqual(friendRequestState({ ...base, metadata: { requestVersion: 1 } }, viewer, friendship), { status: "superseded", canRespond: false });
  assert.deepEqual(friendRequestState({ ...base, metadata: { requestType: "accepted", requestVersion: 2 } }, viewer, { ...friendship, status: "accepted" }), { status: "accepted", canRespond: false });
  assert.deepEqual(friendRequestState({ ...base, metadata: { requestVersion: 2 } }, viewer, { ...friendship, status: "declined" }), { status: "declined", canRespond: false });
  assert.equal(preferenceForKind.acknowledgement, "feelings");
});
