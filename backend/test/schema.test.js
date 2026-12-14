const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

for (const name of ["User", "Notification", "Session", "SecurityEvent", "Activity", "DailyMood", "MindfulnessSession", "Friendship", "Invite", "Chat", "Message"]) require("../../models/" + name);

test("assigned schemas validate profile, chat and relationship invariants without connecting to MongoDB", async () => {
  const User = mongoose.model("User");
  const Chat = mongoose.model("Chat");
  const Friendship = mongoose.model("Friendship");
  const Activity = mongoose.model("Activity");
  const DailyMood = mongoose.model("DailyMood");
  const MindfulnessSession = mongoose.model("MindfulnessSession");
  const inviteId = new mongoose.Types.ObjectId();
  const user = new User({ name: "Example Person", email: "example@example.com", passwordHash: "hash", inviteId, avatarPosition: { objectPosition: "12% 88%", zoom: 1.5 } });
  await user.validate();

  const directUser = new User({ name: "Direct Registration", email: "direct@example.com", passwordHash: "hash" });
  await directUser.validate();
  assert.equal(directUser.inviteId, null);
  assert.equal(directUser.dnd.timezone, "Asia/Kolkata");
  const invalidTimezoneUser = new User({ name: "Invalid Time Zone", email: "timezone@example.com", passwordHash: "hash", dnd: { timezone: "browser" } });
  await assert.rejects(invalidTimezoneUser.validate(), (error) => Boolean(error.errors["dnd.timezone"]));

  const invalidUser = new User({ name: "Example Person", email: "not-an-email", passwordHash: "hash", inviteId, avatarPosition: { objectPosition: "bad", zoom: 3 } });
  await assert.rejects(invalidUser.validate(), (error) => Boolean(error.errors.email && error.errors["avatarPosition.objectPosition"] && error.errors["avatarPosition.zoom"]));

  const shortChat = new Chat({ participants: [new mongoose.Types.ObjectId()] });
  await assert.rejects(shortChat.validate(), (error) => Boolean(error.errors.participants));
  const groupOwner = new mongoose.Types.ObjectId();
  const groupChat = new Chat({
    participants: [groupOwner, new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()],
    group: true,
    owner: groupOwner,
    admins: [groupOwner]
  });
  await groupChat.validate();
  const ownerlessGroup = new Chat({
    participants: [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()],
    group: true
  });
  await assert.rejects(ownerlessGroup.validate(), (error) => Boolean(error.errors.owner && error.errors.admins));

  const friendship = new Friendship({ userA: new mongoose.Types.ObjectId(), userB: new mongoose.Types.ObjectId(), requestedBy: new mongoose.Types.ObjectId() });
  await assert.rejects(friendship.validate(), (error) => Boolean(error.errors.requestedBy));
  const validFriendship = new Friendship({ userA: user._id, userB: directUser._id, requestedBy: user._id });
  await validFriendship.validate();
  assert.equal(validFriendship.requestVersion, 1);
  const savedActivity = new Activity({ sender: user._id, recipient: directUser._id, emotion: "Gratitude", message: "Thank you", savedBy: [{ user: directUser._id }] });
  await savedActivity.validate();
  assert.equal(String(savedActivity.savedBy[0].user), String(directUser._id));
  assert.equal(savedActivity.deletedAt, null);
  const deletedActivity = new Activity({
    sender: user._id,
    recipient: directUser._id,
    emotion: "Deleted",
    message: "This feeling is no longer available.",
    deletedAt: new Date()
  });
  await deletedActivity.validate();
  const invalidDeletedActivity = new Activity({
    sender: user._id,
    recipient: directUser._id,
    emotion: "Deleted",
    message: "A new activity cannot use the tombstone emotion."
  });
  await assert.rejects(invalidDeletedActivity.validate(), (error) => Boolean(error.errors.emotion));
  const idempotentActivity = new Activity({ sender: user._id, recipient: directUser._id, clientId: "feeling-client-1", emotion: "Love", message: "One feeling" });
  await idempotentActivity.validate();
  assert.equal(idempotentActivity.clientId, "feeling-client-1");
  const dailyMood = new DailyMood({ user: user._id, dateKey: "2026-12-02", timezone: "Asia/Kolkata", mood: "Happy" });
  await dailyMood.validate();
  const invalidMood = new DailyMood({ user: user._id, dateKey: "02-12-2026", timezone: "Asia/Kolkata", mood: "Joyful" });
  await assert.rejects(invalidMood.validate(), (error) => Boolean(error.errors.dateKey && error.errors.mood));
  const mindfulnessSession = new MindfulnessSession({ user: user._id, activity: "Breathing", minutes: 3 });
  await mindfulnessSession.validate();
  const activeMindfulnessSession = new MindfulnessSession({
    user: user._id,
    activity: "Breathing",
    minutes: 3,
    status: "in-progress",
    startedAt: new Date(),
    completedAt: null
  });
  await activeMindfulnessSession.validate();
  const activeSessionIndex = MindfulnessSession.schema.indexes().find(([, options]) => options.name === "mindfulness_one_active_session_per_user");
  assert.equal(activeSessionIndex[1].unique, true);
  assert.equal(activeSessionIndex[1].partialFilterExpression.status, "in-progress");
  const invalidMindfulnessSession = new MindfulnessSession({ user: user._id, activity: "Unknown", minutes: 0 });
  await assert.rejects(invalidMindfulnessSession.validate(), (error) => Boolean(error.errors.activity && error.errors.minutes));
});

test("existing admin roles remain valid when login updates the account", async () => {
  const User = mongoose.model("User");
  const passwordHash = "existing-password-hash";
  const admin = User.hydrate({
    _id: new mongoose.Types.ObjectId(),
    name: "Admin",
    email: "admin@gmail.com",
    passwordHash,
    roles: ["user", "superadmin"]
  });
  admin.lastLoginAt = new Date();

  await admin.validate();

  assert.deepEqual(admin.roles, ["user", "superadmin"]);
  assert.equal(admin.passwordHash, passwordHash);
});

test("message collaboration fields and private conversation settings validate without MongoDB", async () => {
  const Chat = mongoose.model("Chat");
  const Message = mongoose.model("Message");
  const owner = new mongoose.Types.ObjectId();
  const chat = new Chat({ participants: [owner, new mongoose.Types.ObjectId()], settings: [{ user: owner, pinned: true, muted: true, muteLabel: "8h", mutedUntil: new Date(Date.now() + 60_000) }] });
  await chat.validate();
  assert.equal(chat.settings[0].pinned, true);
  assert.equal(chat.settings[0].muteLabel, "8h");
  assert.ok(chat.settings[0].mutedUntil);
  assert.equal(chat.settings[0].archived, false);

  const pinnedMessageId = new mongoose.Types.ObjectId();
  chat.pinnedMessages.push({ message: pinnedMessageId, pinnedBy: owner, pinnedAt: new Date() });
  await chat.validate();
  assert.equal(String(chat.pinnedMessages[0].message), String(pinnedMessageId));
  assert.equal(String(chat.pinnedMessages[0].pinnedBy), String(owner));
  assert.ok(chat.pinnedMessages[0].pinnedAt);
  chat.pinnedMessages.push({ message: pinnedMessageId, pinnedBy: owner });
  await assert.rejects(chat.validate(), (error) => Boolean(error.errors.pinnedMessages));
  chat.pinnedMessages.pop();

  const message = new Message({ chat: chat._id, sender: owner, clientId: "review-client-1", body: "A thoughtful note", reactions: [{ user: owner, emotion: "Gratitude" }] });
  await message.validate();
  assert.equal(message.reactions[0].emotion, "Gratitude");
  const emojiReaction = new Message({ chat: chat._id, sender: owner, clientId: "review-client-emoji", body: "An emoji reaction", reactions: [{ user: owner, emoji: "😂" }] });
  await emojiReaction.validate();
  assert.equal(emojiReaction.reactions[0].emoji, "😂");
  const invalidReaction = new Message({ chat: chat._id, sender: owner, clientId: "review-client-2", body: "A note", reactions: [{ user: owner, emotion: "Like" }] });
  await assert.rejects(invalidReaction.validate(), (error) => Boolean(error.errors["reactions.0.emotion"]));
});

test("Friendship requestedBy validator supports Mongoose update query context without bypassing participant checks", () => {
  const Friendship = mongoose.model("Friendship");
  const validator = Friendship.schema.path("requestedBy").validators.find((entry) => entry.message === "Requester must be a friendship participant.").validator;
  const userA = new mongoose.Types.ObjectId();
  const userB = new mongoose.Types.ObjectId();
  const outsider = new mongoose.Types.ObjectId();

  const upsertQuery = {
    getQuery: () => ({ userA, userB }),
    getUpdate: () => ({ $setOnInsert: { userA, userB, requestedBy: userA, status: "pending", requestVersion: 1 } })
  };
  assert.equal(validator.call(upsertQuery, userA), true);
  assert.equal(validator.call(upsertQuery, userB), true);
  assert.equal(validator.call(upsertQuery, outsider), false);

  const resendQuery = {
    getQuery: () => ({ _id: new mongoose.Types.ObjectId(), userA, userB, status: { $in: ["declined", "removed"] } }),
    getUpdate: () => ({ $set: { requestedBy: userB, status: "pending", respondedAt: null }, $inc: { requestVersion: 1 } })
  };
  assert.equal(validator.call(resendQuery, userB), true);
  assert.equal(validator.call(resendQuery, outsider), false);

  const missingParticipantsQuery = {
    getQuery: () => ({ _id: new mongoose.Types.ObjectId() }),
    getUpdate: () => ({ $set: { requestedBy: userA } })
  };
  assert.equal(validator.call(missingParticipantsQuery, userA), false);
});
