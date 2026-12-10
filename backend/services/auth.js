const bcrypt = require("bcrypt");
const crypto = require("crypto");
const Session = require("../../models/Session");
const User = require("../../models/User");
const { sessionDays } = require("../config/env");
const { deviceInfo } = require("./security");
const { signSession, setSessionCookie, clearSessionCookie } = require("../middleware/auth");
const { disconnectSession, disconnectUser } = require("./socket-sessions");

async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

async function comparePassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

// Pre-computed bcrypt hash (cost 12) of a random value. Comparing against it
// when the account does not exist keeps login timing uniform so the response
// time cannot be used to discover registered email addresses.
const DUMMY_PASSWORD_HASH = "$2b$12$DaSH2sn1BEO2pDDJv0G/5O4n/qQ4Gkk.eBGPkSdynyToIXgYxyFrS";

async function verifyPassword(password, passwordHash) {
  const valid = await bcrypt.compare(password, passwordHash || DUMMY_PASSWORD_HASH);
  return Boolean(passwordHash) && valid;
}

function hashOpaqueToken(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

async function createSession({ user, req, res }) {
  const userAgent = req.get("user-agent") || "";
  const device = deviceInfo(userAgent);
  const now = new Date();
  const session = await Session.create({
    user: user._id,
    userAgent,
    ...device,
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    current: true,
    lastActiveAt: now,
    expiresAt: new Date(now.getTime() + sessionDays * 24 * 60 * 60 * 1000)
  });
  user.lastLoginAt = now;
  user.lastSeenAt = now;
  await user.save();
  const token = signSession(user._id, session._id);
  setSessionCookie(res, token);
  return { session, token };
}

async function revokeSession(session, reason = "logout", io = null) {
  if (!session) return;
  session.revokedAt = new Date();
  session.revokedReason = reason;
  session.current = false;
  await session.save();
  disconnectSession(io, session._id);
}

async function revokeAllSessions(userId, reason = "logout_all", io = null) {
  const sessions = await Session.find({ user: userId, revokedAt: null }).select("_id").lean();
  const result = await Session.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: reason, current: false } }
  );
  for (const session of sessions) disconnectSession(io, session._id);
  disconnectUser(io, userId);
  return result;
}

async function revokeOtherSessions(userId, keepSessionId, reason = "password_changed", io = null) {
  const sessions = await Session.find({
    user: userId,
    _id: { $ne: keepSessionId },
    revokedAt: null
  }).select("_id").lean();
  if (!sessions.length) return { modifiedCount: 0 };
  const result = await Session.updateMany(
    { _id: { $in: sessions.map((session) => session._id) } },
    { $set: { revokedAt: new Date(), revokedReason: reason, current: false } }
  );
  for (const session of sessions) disconnectSession(io, session._id);
  return result;
}

async function findUserWithPassword(email) {
  return User.findOne({ email, deletedAt: null }).select("+passwordHash +passwordResetTokenHash +emailVerificationTokenHash");
}

module.exports = { DUMMY_PASSWORD_HASH, hashPassword, comparePassword, verifyPassword, hashOpaqueToken, createSession, revokeSession, revokeAllSessions, revokeOtherSessions, findUserWithPassword, clearSessionCookie };
