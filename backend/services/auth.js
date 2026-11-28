const bcrypt = require("bcrypt");
const crypto = require("crypto");
const Session = require("../../models/Session");
const User = require("../../models/User");
const { sessionDays } = require("../config/env");
const { deviceInfo } = require("./security");
const { signSession, setSessionCookie, clearSessionCookie } = require("../middleware/auth");

async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

async function comparePassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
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

async function revokeSession(session, reason = "logout") {
  if (!session) return;
  session.revokedAt = new Date();
  session.revokedReason = reason;
  session.current = false;
  await session.save();
}

async function revokeAllSessions(userId, reason = "logout_all") {
  return Session.updateMany({ user: userId, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: reason, current: false } });
}

async function findUserWithPassword(email) {
  return User.findOne({ email, deletedAt: null }).select("+passwordHash +passwordResetTokenHash +emailVerificationTokenHash");
}

module.exports = { hashPassword, comparePassword, hashOpaqueToken, createSession, revokeSession, revokeAllSessions, findUserWithPassword, clearSessionCookie };
