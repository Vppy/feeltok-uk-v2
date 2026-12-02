const Friendship = require("../../models/Friendship");
const User = require("../../models/User");
const Chat = require("../../models/Chat");

function userId(value) {
  const id = value?._id || value?.id || value;
  return id === undefined || id === null ? "" : String(id);
}

async function readableReceiptUsers(participantIds) {
  const ids = [...new Set((participantIds || []).map(userId).filter(Boolean))];
  if (!ids.length) return new Set();
  const users = await User.find({ _id: { $in: ids }, deletedAt: null }).select("_id privacy.readReceipts").lean();
  return new Set(users.filter((user) => user.privacy?.readReceipts !== false).map((user) => String(user._id)));
}

function filterReadBy(readBy, readableIds) {
  if (!Array.isArray(readBy) || !readableIds) return readBy || [];
  return readBy.filter((entry) => readableIds.has(userId(entry.user)));
}

async function hasOnlineSocket(io, id) {
  if (!io || !id) return false;
  const sockets = await io.in("user:" + id).fetchSockets();
  return sockets.length > 0;
}

async function visiblePresence(io, viewerId, target) {
  if (!target) return { online: false, lastSeenAt: null };
  const blocked = (target.blockedUsers || []).some((id) => String(id) === String(viewerId));
  if (blocked) return { online: false, lastSeenAt: null };
  const viewer = await User.findById(viewerId).select("blockedUsers").lean();
  if ((viewer?.blockedUsers || []).some((id) => String(id) === String(target._id))) return { online: false, lastSeenAt: null };
  const online = target.privacy?.onlineStatus !== false && await hasOnlineSocket(io, target._id);
  return {
    online,
    lastSeenAt: target.privacy?.lastSeen !== false ? target.lastSeenAt || null : null
  };
}

async function friendshipIds(id) {
  const friendships = await Friendship.find({ status: "accepted", $or: [{ userA: id }, { userB: id }] }).lean();
  return friendships.map((friendship) => String(friendship.userA) === String(id) ? friendship.userB : friendship.userA);
}

async function broadcastPresence(io, id) {
  if (!io || !id) return;
  const user = await User.findOne({ _id: id, deletedAt: null, deactivatedAt: null }).select("privacy blockedUsers lastSeenAt").lean();
  if (!user) return;
  const online = user.privacy?.onlineStatus !== false && await hasOnlineSocket(io, id);
  const friendIds = await friendshipIds(id);
  const recipients = await User.find({ _id: { $in: friendIds }, deletedAt: null, deactivatedAt: null }).select("_id blockedUsers").lean();
  for (const recipient of recipients) {
    const blocked = (user.blockedUsers || []).some((blockedId) => String(blockedId) === String(recipient._id)) || (recipient.blockedUsers || []).some((blockedId) => String(blockedId) === String(id));
    if (blocked) continue;
    io.to("user:" + recipient._id).emit("presence", {
      userId: id,
      online,
      lastSeenAt: user.privacy?.lastSeen !== false ? user.lastSeenAt || null : null
    });
  }
}

async function sendPresenceSnapshot(io, viewerId) {
  if (!io || !viewerId) return;
  const viewer = await User.findOne({ _id: viewerId, deletedAt: null, deactivatedAt: null }).select("blockedUsers").lean();
  if (!viewer) return;
  const ids = await friendshipIds(viewerId);
  const targets = await User.find({ _id: { $in: ids }, deletedAt: null, deactivatedAt: null }).select("_id privacy blockedUsers lastSeenAt").lean();
  for (const target of targets) {
    const value = await visiblePresence(io, viewerId, target);
    io.to("user:" + viewerId).emit("presence", { userId: target._id, ...value });
  }
}

async function touchLastSeen(id) {
  if (!id) return null;
  const lastSeenAt = new Date();
  await User.updateOne({ _id: id, deletedAt: null, deactivatedAt: null }, { $set: { lastSeenAt } });
  return lastSeenAt;
}

async function broadcastReadReceiptPreference(io, id, enabled) {
  if (!io || !id) return;
  const chats = await Chat.find({ participants: id }).select("participants").lean();
  const recipients = new Set(chats.flatMap((chat) => (chat.participants || []).map(userId)));
  for (const recipientId of recipients) {
    io.to("user:" + recipientId).emit("read-receipts:privacy", { userId: id, enabled: Boolean(enabled) });
  }
}

module.exports = { userId, readableReceiptUsers, filterReadBy, visiblePresence, broadcastPresence, sendPresenceSnapshot, touchLastSeen, broadcastReadReceiptPreference };
