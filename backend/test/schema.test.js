const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

for (const name of ["User", "Notification", "Session", "SecurityEvent", "Activity", "Friendship", "Invite", "Chat", "Message"]) require("../../models/" + name);

test("assigned schemas validate profile, chat and relationship invariants without connecting to MongoDB", async () => {
  const User = mongoose.model("User");
  const Chat = mongoose.model("Chat");
  const Friendship = mongoose.model("Friendship");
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
});
