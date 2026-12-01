const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

for (const name of ["User", "Notification", "Session", "SecurityEvent", "Activity", "Friendship", "Invite", "Chat", "Message"]) require("../../models/" + name);

test("assigned schemas validate profile, chat and relationship invariants without connecting to MongoDB", async () => {
  const User = mongoose.model("User");
  const Chat = mongoose.model("Chat");
  const Friendship = mongoose.model("Friendship");
  const Activity = mongoose.model("Activity");
  const inviteId = new mongoose.Types.ObjectId();
  const user = new User({ name: "Example Person", email: "example@example.com", passwordHash: "hash", inviteId, avatarPosition: { objectPosition: "12% 88%", zoom: 1.5 } });
  await user.validate();

  const directUser = new User({ name: "Direct Registration", email: "direct@example.com", passwordHash: "hash" });
  await directUser.validate();
  assert.equal(directUser.inviteId, null);

  const invalidUser = new User({ name: "Example Person", email: "not-an-email", passwordHash: "hash", inviteId, avatarPosition: { objectPosition: "bad", zoom: 3 } });
  await assert.rejects(invalidUser.validate(), (error) => Boolean(error.errors.email && error.errors["avatarPosition.objectPosition"] && error.errors["avatarPosition.zoom"]));

  const shortChat = new Chat({ participants: [new mongoose.Types.ObjectId()] });
  await assert.rejects(shortChat.validate(), (error) => Boolean(error.errors.participants));

  const friendship = new Friendship({ userA: new mongoose.Types.ObjectId(), userB: new mongoose.Types.ObjectId(), requestedBy: new mongoose.Types.ObjectId() });
  await assert.rejects(friendship.validate(), (error) => Boolean(error.errors.requestedBy));
  const savedActivity = new Activity({ sender: user._id, recipient: directUser._id, emotion: "Gratitude", message: "Thank you", savedBy: [{ user: directUser._id }] });
  await savedActivity.validate();
  assert.equal(String(savedActivity.savedBy[0].user), String(directUser._id));
});

test("message collaboration fields and private conversation settings validate without MongoDB", async () => {
  const Chat = mongoose.model("Chat");
  const Message = mongoose.model("Message");
  const owner = new mongoose.Types.ObjectId();
  const chat = new Chat({ participants: [owner, new mongoose.Types.ObjectId()], settings: [{ user: owner, pinned: true, muted: true }] });
  await chat.validate();
  assert.equal(chat.settings[0].pinned, true);
  assert.equal(chat.settings[0].archived, false);

  const message = new Message({ chat: chat._id, sender: owner, clientId: "review-client-1", body: "A thoughtful note", reactions: [{ user: owner, emotion: "Gratitude" }] });
  await message.validate();
  assert.equal(message.reactions[0].emotion, "Gratitude");
  const emojiReaction = new Message({ chat: chat._id, sender: owner, clientId: "review-client-emoji", body: "An emoji reaction", reactions: [{ user: owner, emoji: "😂" }] });
  await emojiReaction.validate();
  assert.equal(emojiReaction.reactions[0].emoji, "😂");
  const invalidReaction = new Message({ chat: chat._id, sender: owner, clientId: "review-client-2", body: "A note", reactions: [{ user: owner, emotion: "Like" }] });
  await assert.rejects(invalidReaction.validate(), (error) => Boolean(error.errors["reactions.0.emotion"]));
});
