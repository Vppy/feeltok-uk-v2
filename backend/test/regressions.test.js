const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Chat = require("../../models/Chat");
const Message = require("../../models/Message");
const Activity = require("../../models/Activity");
const Notification = require("../../models/Notification");
const Story = require("../../models/Story");
const DailyMood = require("../../models/DailyMood");
const Friendship = require("../../models/Friendship");
const Invite = require("../../models/Invite");
const MindfulnessSession = require("../../models/MindfulnessSession");
const SecurityEvent = require("../../models/SecurityEvent");
const Session = require("../../models/Session");
const User = require("../../models/User");
const { createUserExportStream } = require("../services/export");
const { messagePayload, removeUserFromChatRoom } = require("../services/chat-messages");
const { createNotification, friendRequestState, preferenceForKind, initializeNotificationIndexes } = require("../services/notifications");
const { getMutualFriendsByTarget } = require("../services/friendships");
const { migrateActivityTombstones } = require("../services/account-deletion");
const authRouter = require("../routes/auth");
const { safeMongoError } = require("../config/db");

test("user export streams complete personal collections without private related-user metadata", async () => {
  const userId = new mongoose.Types.ObjectId();
  const otherId = new mongoose.Types.ObjectId();
  const createdAt = new Date("2026-12-01T10:00:00Z");
  const chatId = new mongoose.Types.ObjectId();
  const rowsByModel = new Map([
    [Activity, [{ _id: new mongoose.Types.ObjectId(), sender: userId, recipient: otherId, emotion: "Gratitude", message: "Thanks", savedBy: [], createdAt }]],
    [Chat, [{ _id: chatId, participants: [userId, otherId], settings: [{ user: userId, muted: true }], createdAt }]],
    [DailyMood, [{ user: userId, dateKey: "2026-12-01", timezone: "Asia/Kolkata", mood: "Calm", skipped: false, createdAt }]],
    [Friendship, [{ userA: userId, userB: otherId, requestedBy: userId, status: "accepted", createdAt }]],
    [Invite, [{ _id: new mongoose.Types.ObjectId(), createdBy: userId, usedBy: otherId, code: "INVITE_SECRET", email: "private@example.com", status: "used", createdAt }]],
    [Message, [{
      _id: new mongoose.Types.ObjectId(),
      chat: chatId,
      sender: otherId,
      body: "Conversation message",
      readBy: [{ user: otherId, readAt: createdAt }, { user: userId, readAt: createdAt }],
      reactions: [{ user: otherId, emoji: "❤️", createdAt }],
      createdAt
    }]],
    [MindfulnessSession, [{ user: userId, activity: "Breathing", minutes: 5, completedAt: createdAt, createdAt }]],
    [Notification, [{ user: userId, actor: otherId, kind: "message", title: "New message", body: "A private notification body", metadata: { privateValue: "omit" }, createdAt }]],
    [Story, [{
      _id: new mongoose.Types.ObjectId(),
      title: "A saved story",
      slug: "a-saved-story",
      excerpt: "A short story",
      content: "A thoughtful story for the export.",
      category: "Gratitude",
      coverImageUrl: "",
      readTime: 1,
      author: otherId,
      status: "published",
      publishedAt: createdAt,
      savedBy: [userId, otherId],
      createdAt,
      updatedAt: createdAt
    }]],
    [SecurityEvent, [{ user: userId, type: "login_success", ipAddress: "192.0.2.1", userAgent: "private agent", metadata: { privateValue: "omit" }, createdAt }]],
    [Session, [{ user: userId, browser: "Browser", operatingSystem: "OS", ipAddress: "192.0.2.1", userAgent: "private agent", tokenHash: "SESSION_SECRET", createdAt }]]
  ]);
  const originalFindById = User.findById;
  const originalFinds = [...rowsByModel.keys()].map((model) => [model, model.find]);
  const account = {
    _id: userId,
    email: "owner@example.com",
    name: "Owner",
    passwordHash: "PASSWORD_SECRET",
    passwordResetTokenHash: "RESET_SECRET",
    emailVerificationTokenHash: "VERIFY_SECRET",
    blockedUsers: [otherId],
    createdAt
  };
  const makeCursor = (rows) => ({
    async *[Symbol.asyncIterator]() {
      for (const row of rows) yield row;
    },
    async close() {}
  });
  const queryFor = (rows) => ({
    select() { return this; },
    sort() { return this; },
    lean() { return this; },
    cursor() { return makeCursor(rows); }
  });

  User.findById = () => ({ select() { return this; }, lean: async () => account });
  for (const [model, rows] of rowsByModel) model.find = () => queryFor(rows);

  try {
    let output = "";
    let chunkCount = 0;
    for await (const chunk of createUserExportStream({ _id: userId })) {
      output += chunk.toString();
      chunkCount += 1;
    }
    const exported = JSON.parse(output).data;
    assert.ok(chunkCount > 1);
    assert.equal(exported.dailyMoods[0].mood, "Calm");
    assert.equal(exported.mindfulnessSessions[0].minutes, 5);
    assert.equal(exported.invites[0].used, true);
    assert.equal(exported.feelings[0].direction, "sent");
    assert.equal(exported.stories[0].title, "A saved story");
    assert.equal(exported.stories[0].saved, true);
    assert.equal("savedBy" in exported.stories[0], false);
    assert.equal(exported.messages[0].readByYouAt, createdAt.toISOString());
    assert.equal(exported.messages[0].reactions[0].byYou, false);
    assert.equal(exported.sessions[0].ipAddress, undefined);
    assert.equal(exported.sessions[0].userAgent, undefined);
    assert.equal(exported.securityEvents[0].ipAddress, undefined);
    assert.equal(exported.notifications[0].actor, undefined);
    assert.equal(exported.invites[0].code, undefined);
    assert.equal(exported.invites[0].email, undefined);
    assert.equal(output.includes("PASSWORD_SECRET"), false);
    assert.equal(output.includes("SESSION_SECRET"), false);
    assert.equal(output.includes("INVITE_SECRET"), false);
    assert.equal(output.includes("192.0.2.1"), false);
  } finally {
    User.findById = originalFindById;
    for (const [model, find] of originalFinds) model.find = find;
  }
});

test("mutual friends use accepted relationships and filter duplicates, blocks and private profiles in batches", async () => {
  const viewerId = new mongoose.Types.ObjectId();
  const firstTargetId = new mongoose.Types.ObjectId();
  const secondTargetId = new mongoose.Types.ObjectId();
  const visibleId = new mongoose.Types.ObjectId();
  const privateId = new mongoose.Types.ObjectId();
  const blockedId = new mongoose.Types.ObjectId();
  let friendshipQueries = 0;
  let userQueries = 0;
  const originalFriendshipFind = Friendship.find;
  const originalUserFind = User.find;
  const friendshipRows = [
    { userA: viewerId, userB: visibleId },
    { userA: viewerId, userB: privateId },
    { userA: viewerId, userB: blockedId },
    { userA: firstTargetId, userB: visibleId },
    { userA: firstTargetId, userB: privateId },
    { userA: firstTargetId, userB: blockedId },
    { userA: firstTargetId, userB: viewerId },
    { userA: secondTargetId, userB: visibleId },
    { userA: secondTargetId, userB: visibleId }
  ];

  Friendship.find = (query) => {
    friendshipQueries += 1;
    assert.equal(query.status, "accepted");
    return { select() { return this; }, lean: async () => friendshipRows };
  };
  User.find = (query) => {
    userQueries += 1;
    assert.ok(query._id.$in.some((id) => String(id) === String(visibleId)));
    return {
      select() {
        return this;
      },
      lean: async () => [
        { _id: visibleId, name: "Visible friend", privacy: { profileVisibility: "friends" }, blockedUsers: [] },
        { _id: privateId, name: "Private friend", privacy: { profileVisibility: "private" }, blockedUsers: [] },
        { _id: blockedId, name: "Blocking friend", privacy: { profileVisibility: "everyone" }, blockedUsers: [viewerId] }
      ]
    };
  };

  try {
    const viewer = { _id: viewerId, blockedUsers: [] };
    const results = await getMutualFriendsByTarget(viewer, [
      { _id: firstTargetId, blockedUsers: [visibleId] },
      { _id: secondTargetId, blockedUsers: [] }
    ]);
    assert.equal(friendshipQueries, 1);
    assert.equal(userQueries, 1);
    assert.deepEqual(results.get(String(firstTargetId)), []);
    assert.deepEqual(results.get(String(secondTargetId)).map((friend) => String(friend._id)), [String(visibleId)]);
  } finally {
    Friendship.find = originalFriendshipFind;
    User.find = originalUserFind;
  }
});

test("notification deduplication index and creation use recipient-scoped atomic upserts", async () => {
  assert.equal(Notification.schema.options.autoIndex, false);
  const dedupeIndex = Notification.schema.indexes().find(([fields, options]) =>
    fields.user === 1 && fields.dedupeKey === 1 && options.unique
  );
  assert.ok(dedupeIndex);
  assert.deepEqual(dedupeIndex[1].partialFilterExpression, { dedupeKey: { $type: "string" } });

  const originalInit = Notification.init;
  const originalFindOneAndUpdate = Notification.findOneAndUpdate;
  const user = { _id: new mongoose.Types.ObjectId() };
  const calls = [];
  let stored;
  Notification.init = async () => Notification;
  Notification.findOneAndUpdate = async (filter, update, options) => {
    calls.push({ filter, update, options });
    const created = !stored;
    stored = {
      ...(stored || { _id: new mongoose.Types.ObjectId(), user: user._id, readAt: null, deletedAt: null }),
      ...update.$set
    };
    return {
      value: { ...stored, populate: async () => stored },
      lastErrorObject: { updatedExisting: !created }
    };
  };

  try {
    await Promise.all([
      createNotification({
        app: { get: () => null },
        user,
        kind: "activity",
        entityId: new mongoose.Types.ObjectId(),
        dedupeKey: "activity:event-1",
        title: "A feeling",
        body: "First delivery"
      }),
      createNotification({
        app: { get: () => null },
        user,
        kind: "activity",
        entityId: new mongoose.Types.ObjectId(),
        dedupeKey: "activity:event-1",
        title: "A feeling",
        body: "Retry delivery"
      })
    ]);

    const readAt = new Date();
    stored.readAt = readAt;
    await createNotification({
      app: { get: () => null },
      user,
      kind: "activity",
      entityId: stored.entityId,
      dedupeKey: "activity:event-1",
      title: "A feeling",
      body: "Refreshed delivery"
    });

    assert.equal(calls.length, 3);
    assert.ok(calls.every(({ filter, options }) =>
      String(filter.user) === String(user._id) &&
      filter.dedupeKey === "activity:event-1" &&
      options.upsert === true &&
      options.includeResultMetadata === true
    ));
    assert.equal(stored.body, "Refreshed delivery");
    assert.equal(stored.readAt, readAt);
    assert.equal(calls[2].update.$set.readAt, undefined);
  } finally {
    Notification.init = originalInit;
    Notification.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("notification index initialization merges existing duplicates before enforcing uniqueness", async () => {
  const userId = new mongoose.Types.ObjectId();
  const firstCreatedAt = new Date("2026-12-01T10:00:00Z");
  const secondCreatedAt = new Date("2026-12-02T10:00:00Z");
  const notifications = [
    {
      _id: new mongoose.Types.ObjectId(),
      user: userId,
      dedupeKey: "message:event-1",
      kind: "message",
      title: "New message",
      body: "Original delivery",
      readAt: null,
      deletedAt: null,
      createdAt: firstCreatedAt,
      updatedAt: firstCreatedAt
    },
    {
      _id: new mongoose.Types.ObjectId(),
      user: userId,
      dedupeKey: "message:event-1",
      kind: "message",
      title: "New message",
      body: "Refreshed delivery",
      readAt: secondCreatedAt,
      deletedAt: null,
      deliveredAt: secondCreatedAt,
      createdAt: secondCreatedAt,
      updatedAt: secondCreatedAt
    }
  ];
  const collection = Notification.collection;
  const originals = {
    find: collection.find,
    updateOne: collection.updateOne,
    deleteOne: collection.deleteOne,
    createIndex: collection.createIndex,
    indexes: collection.indexes,
    dropIndex: collection.dropIndex
  };
  const createdIndexes = [];

  collection.find = () => ({
    sort() { return this; },
    batchSize() { return this; },
    async close() {},
    async *[Symbol.asyncIterator]() {
      for (const notification of [...notifications]) yield notification;
    }
  });
  collection.updateOne = async ({ _id }, update) => {
    const row = notifications.find((item) => String(item._id) === String(_id));
    Object.assign(row, update.$set);
    return { matchedCount: row ? 1 : 0 };
  };
  collection.deleteOne = async ({ _id }) => {
    const index = notifications.findIndex((item) => String(item._id) === String(_id));
    if (index >= 0) notifications.splice(index, 1);
    return { deletedCount: index >= 0 ? 1 : 0 };
  };
  collection.createIndex = async (fields, options) => {
    createdIndexes.push({ fields, options });
    return "created";
  };
  collection.indexes = async () => [];
  collection.dropIndex = async () => "dropped";

  try {
    await initializeNotificationIndexes();
    assert.equal(notifications.length, 1);
    assert.equal(notifications[0].body, "Refreshed delivery");
    assert.equal(notifications[0].readAt, null);
    assert.equal(notifications[0].createdAt, firstCreatedAt);
    assert.equal(notifications[0].updatedAt, secondCreatedAt);
    assert.ok(createdIndexes.some(({ fields, options }) =>
      fields.user === 1 && fields.dedupeKey === 1 && options.unique
    ));
  } finally {
    collection.find = originals.find;
    collection.updateOne = originals.updateOne;
    collection.deleteOne = originals.deleteOne;
    collection.createIndex = originals.createIndex;
    collection.indexes = originals.indexes;
    collection.dropIndex = originals.dropIndex;
  }
});

test("invite redemption claims only the observed recipient email inside the user-creation transaction", async () => {
  const registerRoute = authRouter.stack.find((layer) => layer.route?.path === "/register");
  const handler = registerRoute.route.stack[registerRoute.route.stack.length - 1].handle;
  const inviteId = new mongoose.Types.ObjectId();
  const createdUser = { _id: new mongoose.Types.ObjectId() };
  const invite = {
    _id: inviteId,
    code: "INVITECODE",
    email: "owner@example.com",
    status: "pending",
    expiresAt: new Date(Date.now() + 60_000)
  };
  const originalStartSession = mongoose.startSession;
  const originalInviteFind = Invite.findOne;
  const originalInviteClaim = Invite.findOneAndUpdate;
  const originalUserExists = User.exists;
  const originalUserCreate = User.create;
  const originalUserDelete = User.deleteOne;
  let claimFilter;
  let transactionAborted = false;
  let deleteCalls = 0;
  const session = {
    async withTransaction(callback) {
      try {
        await callback();
      } catch (error) {
        transactionAborted = true;
        throw error;
      }
    },
    async endSession() {}
  };
  const response = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };

  mongoose.startSession = async () => session;
  Invite.findOne = async () => invite;
  Invite.findOneAndUpdate = async (filter, update, options) => {
    claimFilter = filter;
    assert.equal(options.session, session);
    assert.equal(update.$set.usedBy, createdUser._id);
    return null;
  };
  User.exists = async () => null;
  User.create = async (documents, options) => {
    assert.equal(options.session, session);
    return [{ ...createdUser, ...documents[0] }];
  };
  User.deleteOne = async () => {
    deleteCalls += 1;
    return { deletedCount: 1 };
  };

  try {
    await handler({
      body: {
        name: "Example Owner",
        email: "owner@example.com",
        password: "correct horse battery staple",
        inviteToken: invite.code
      },
      app: {}
    }, response);
    assert.equal(response.statusCode, 409);
    assert.equal(response.body.error.code, "INVITE_INVALID");
    assert.equal(claimFilter.email, invite.email);
    assert.equal(claimFilter.status, "pending");
    assert.ok(claimFilter.expiresAt.$gt instanceof Date);
    assert.equal(transactionAborted, true);
    assert.equal(deleteCalls, 0);
  } finally {
    mongoose.startSession = originalStartSession;
    Invite.findOne = originalInviteFind;
    Invite.findOneAndUpdate = originalInviteClaim;
    User.exists = originalUserExists;
    User.create = originalUserCreate;
    User.deleteOne = originalUserDelete;
  }
});

test("MongoDB error redaction removes URI credentials and password-shaped values", () => {
  const value = safeMongoError({
    message: "Failed to connect to mongodb+srv://name:secret@cluster/db password=other-secret"
  });
  assert.equal(value.includes("name:secret"), false);
  assert.equal(value.includes("other-secret"), false);
  assert.equal(value.includes("[redacted-mongodb-uri]"), true);
});

test("account-deletion tombstones retain a schema-valid emotion and remove attachments", async () => {
  const originalUpdateMany = Activity.updateMany;
  let migration;
  Activity.updateMany = async (filter, update) => {
    migration = { filter, update };
    return { modifiedCount: 2 };
  };

  try {
    assert.equal(await migrateActivityTombstones(), 2);
    assert.deepEqual(migration.filter, { deletedAt: { $type: "date" } });
    assert.equal(migration.update.$set.emotion, "Deleted");
    assert.equal(migration.update.$set.message, "This feeling is no longer available.");
    assert.equal(migration.update.$unset.attachment, "");
    assert.equal(migration.update.$unset.emotion, undefined);
  } finally {
    Activity.updateMany = originalUpdateMany;
  }
});

test("direct-chat identity is protected by a canonical sparse unique pair key", () => {
  const pairIndex = Chat.schema.indexes().find(([fields, options]) => fields.pairKey === 1 && options.unique);
  assert.ok(pairIndex, "Chat must have a unique pairKey index");
  assert.equal(pairIndex[1].sparse, true);
  assert.equal(new Chat({ participants: [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()] }).pairKey, undefined);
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

test("deleted chat message payloads suppress original content and references", () => {
  const message = {
    _id: new mongoose.Types.ObjectId(),
    chat: new mongoose.Types.ObjectId(),
    clientId: "client-deleted",
    sender: new mongoose.Types.ObjectId(),
    body: "Private original text",
    emotion: "Love",
    attachment: { kind: "image", url: "/private-image" },
    replyTo: new mongoose.Types.ObjectId(),
    forwardedFrom: new mongoose.Types.ObjectId(),
    deletedAt: new Date(),
    reactions: [{ user: new mongoose.Types.ObjectId(), emoji: "❤️" }],
    readBy: [],
    createdAt: new Date()
  };
  const payload = messagePayload(message);
  assert.equal(payload.body, "This message was deleted.");
  assert.equal(payload.emotion, null);
  assert.equal(payload.attachment, null);
  assert.equal(payload.replyTo, null);
  assert.equal(payload.forwardedFrom, null);
  assert.equal(payload.reactions.length, 1);

  const replyWithDeletedParent = messagePayload({
    ...message,
    deletedAt: null,
    body: "A separate reply",
    replyTo: { _id: new mongoose.Types.ObjectId(), sender: message.sender, body: "Legacy deleted text", deletedAt: new Date() }
  });
  assert.equal(replyWithDeletedParent.replyTo.body, "This message was deleted.");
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
