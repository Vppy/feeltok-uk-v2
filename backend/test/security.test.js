const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { hashPassword, comparePassword } = require("../services/auth");
const { publicUser, requireRole, signSession } = require("../middleware/auth");
const { booleanValue, dateValue, passwordValue, plainObject } = require("../middleware/validation");
const { isQuiet } = require("../services/notifications");

test("bcrypt hashes and verifies passwords without retaining plaintext", async () => {
  const password = "correct horse battery staple";
  const hash = await hashPassword(password);
  assert.notEqual(hash, password);
  assert.equal(await comparePassword(password, hash), true);
  assert.equal(await comparePassword("wrong password", hash), false);
});

test("JWT sessions carry subject and session identifiers", () => {
  const userId = new mongoose.Types.ObjectId();
  const sessionId = new mongoose.Types.ObjectId();
  const token = signSession(userId, sessionId);
  const payload = jwt.verify(token, require("../config/env").jwtSecret);
  assert.equal(payload.sub, String(userId));
  assert.equal(payload.sid, String(sessionId));
  assert.ok(payload.exp > payload.iat);
});

test("public user payload removes internal account and session data", () => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    email: "person@example.com",
    passwordHash: "hash",
    passwordResetTokenHash: "reset",
    emailVerificationTokenHash: "verify",
    inviteId: new mongoose.Types.ObjectId(),
    blockedUsers: [new mongoose.Types.ObjectId()],
    deletedAt: null,
    name: "Person"
  };
  const value = publicUser(user);
  assert.equal(value.name, "Person");
  assert.equal(value.passwordHash, undefined);
  assert.equal(value.passwordResetTokenHash, undefined);
  assert.equal(value.emailVerificationTokenHash, undefined);
  assert.equal(value.inviteId, undefined);
  assert.equal(value.blockedUsers, undefined);
});

test("role middleware denies missing roles and accepts an assigned role", () => {
  let deniedStatus;
  let deniedPayload;
  requireRole("Admin")({ auth: { user: { roles: ["Friend"] } } }, { status(code) { deniedStatus = code; return { json(payload) { deniedPayload = payload; } }; } }, () => { throw new Error("unexpected authorization"); });
  assert.equal(deniedStatus, 403);
  assert.equal(deniedPayload.error.code, "FORBIDDEN");

  let allowed = false;
  requireRole("Admin")({ auth: { user: { roles: ["Admin"] } } }, {}, () => { allowed = true; });
  assert.equal(allowed, true);
});

test("validation rejects string booleans and malformed dates", () => {
  assert.throws(() => booleanValue("false", "enabled"), /true or false/);
  assert.throws(() => dateValue("not-a-date", "Cursor"), /invalid/);
  assert.throws(() => plainObject([]), /must be an object/);
  assert.throws(() => passwordValue("a".repeat(73)), /72 bytes/);
  assert.equal(booleanValue(false, "enabled"), false);
});

test("notification quieting recognizes a permanent mute without database access", () => {
  assert.equal(isQuiet({ notificationPreferences: { muteLabel: "forever" } }), true);
  assert.equal(isQuiet({ notificationPreferences: { muteUntil: new Date(Date.now() + 60_000) } }), true);
  assert.equal(isQuiet({ notificationPreferences: { muteUntil: new Date(Date.now() - 60_000) } }), false);
});
