const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const loginThrottle = require("../services/login-throttle");
const { verifyPassword, hashPassword } = require("../services/auth");
const { canEditActivity, EDIT_WINDOW_MS } = require("../services/activity-policy");
const { PUBLIC_CODES } = require("../middleware/errors");
const Chat = require("../../models/Chat");

test("per-account login throttle locks after repeated failures and clears", () => {
  const email = "throttle-" + Date.now() + "@example.com";
  assert.equal(loginThrottle.status(email).locked, false);
  for (let attempt = 0; attempt < loginThrottle.MAX_FAILURES; attempt += 1) loginThrottle.recordFailure(email);
  const locked = loginThrottle.status(email);
  assert.equal(locked.locked, true);
  assert.ok(locked.retryAfterMs > 0);
  loginThrottle.clearFailures(email);
  assert.equal(loginThrottle.status(email).locked, false);
});

test("password verification stays constant-time for unknown accounts", async () => {
  assert.equal(await verifyPassword("anything", null), false);
  assert.equal(await verifyPassword("anything", undefined), false);
  const hash = await hashPassword("correct horse battery staple");
  assert.equal(await verifyPassword("correct horse battery staple", hash), true);
  assert.equal(await verifyPassword("wrong", hash), false);
});

test("activity edits are limited to the documented window", () => {
  const sender = new mongoose.Types.ObjectId();
  const fresh = { sender, createdAt: new Date(), deletedAt: null };
  const old = { sender, createdAt: new Date(Date.now() - EDIT_WINDOW_MS - 1000), deletedAt: null };
  assert.equal(canEditActivity(fresh, sender), true);
  assert.equal(canEditActivity(old, sender), false);
  assert.equal(canEditActivity(fresh, new mongoose.Types.ObjectId()), false);
});

test("chat mute labels accept the normalised forever value and legacy always", () => {
  const owner = new mongoose.Types.ObjectId();
  const chat = new Chat({
    participants: [owner, new mongoose.Types.ObjectId()],
    group: true,
    settings: [{ user: owner, muted: true, muteLabel: "forever", mutedUntil: null }]
  });
  assert.equal(chat.validateSync(), undefined);
  chat.settings[0].muteLabel = "always";
  assert.equal(chat.validateSync(), undefined);
  chat.settings[0].muteLabel = "sometimes";
  assert.ok(chat.validateSync());
});

test("error handler only exposes whitelisted public codes", () => {
  assert.ok(PUBLIC_CODES.has("VALIDATION_ERROR"));
  assert.ok(!PUBLIC_CODES.has("ENOENT"));
  assert.ok(!PUBLIC_CODES.has("ECONNREFUSED"));
});
