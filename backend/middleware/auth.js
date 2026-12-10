const jwt = require("jsonwebtoken");
const { jwtSecret, jwtExpiresIn, isProduction, sessionDays } = require("../config/env");
const Session = require("../../models/Session");
const User = require("../../models/User");

const COOKIE = "ft_session";

function publicUser(user) {
  if (!user) return null;
  const value = user.toObject ? user.toObject() : { ...user };
  delete value.passwordHash;
  delete value.passwordResetTokenHash;
  delete value.emailVerificationTokenHash;
  delete value.inviteId;
  delete value.avatarImageId;
  delete value.coverImageId;
  delete value.blockedUsers;
  delete value.deactivatedAt;
  delete value.deletedAt;
  delete value.updatedAt;
  delete value.__v;
  return value;
}

function signSession(userId, sessionId) {
  return jwt.sign({ sub: String(userId), sid: String(sessionId) }, jwtSecret, { expiresIn: jwtExpiresIn });
}

function setSessionCookie(res, token) {
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: isProduction ? "strict" : "lax",
    secure: isProduction,
    maxAge: sessionDays * 24 * 60 * 60 * 1000,
    path: "/"
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: isProduction ? "strict" : "lax", secure: isProduction, path: "/" });
}

async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE];
    if (!token) return res.status(401).json({ error: { code: "AUTH_REQUIRED", message: "Authentication is required." } });
    const payload = jwt.verify(token, jwtSecret);
    const session = await Session.findOne({ _id: payload.sid, user: payload.sub, revokedAt: null, expiresAt: { $gt: new Date() } });
    if (!session) return res.status(401).json({ error: { code: "SESSION_REVOKED", message: "Your session is no longer active." } });
    const user = await User.findOne({ _id: payload.sub, deletedAt: null, deactivatedAt: null });
    if (!user) return res.status(401).json({ error: { code: "ACCOUNT_UNAVAILABLE", message: "This account is unavailable." } });

const now = new Date();
const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

// Update session activity only once every 5 minutes
await Session.updateOne(
  {
    _id: session._id,
    $or: [
      { lastActiveAt: { $lte: fiveMinutesAgo } },
      { lastActiveAt: null }
    ]
  },
  { $set: { lastActiveAt: now } }
);

// Update user activity only once every 5 minutes
await User.updateOne(
  {
    _id: user._id,
    deletedAt: null,
    deactivatedAt: null,
    $or: [
      { lastSeenAt: { $lte: fiveMinutesAgo } },
      { lastSeenAt: null }
    ]
  },
  { $set: { lastSeenAt: now } }
);

user.lastSeenAt = now;

    req.auth = { user, session, token, payload };
    next();
  } catch (error) {
    const code = error.name === "TokenExpiredError" ? "SESSION_EXPIRED" : "AUTH_INVALID";
    res.status(401).json({ error: { code, message: "Your session is not valid." } });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth?.user?.roles?.some((role) => roles.includes(role))) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "You do not have permission for this resource." } });
    }
    next();
  };
}

module.exports = { COOKIE, publicUser, signSession, setSessionCookie, clearSessionCookie, authenticate, requireRole };
