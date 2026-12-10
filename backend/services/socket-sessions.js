const Session = require("../../models/Session");
const User = require("../../models/User");

function sessionRoom(sessionId) {
  return "session:" + String(sessionId);
}

function userRoom(userId) {
  return "user:" + String(userId);
}

function disconnectSession(io, sessionId) {
  if (!io || !sessionId) return;
  io.in(sessionRoom(sessionId)).disconnectSockets(true);
}

function disconnectUser(io, userId) {
  if (!io || !userId) return;
  io.in(userRoom(userId)).disconnectSockets(true);
}

async function socketSessionValid(sessionId, userId) {
  if (!sessionId || !userId) return false;
  const [session, user] = await Promise.all([
    Session.findOne({
      _id: sessionId,
      user: userId,
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    }).select("_id").lean(),
    User.findOne({ _id: userId, deletedAt: null, deactivatedAt: null }).select("_id").lean()
  ]);
  return Boolean(session && user);
}

module.exports = { sessionRoom, userRoom, disconnectSession, disconnectUser, socketSessionValid };
