const Friendship = require("../../models/Friendship");
const User = require("../../models/User");
const Chat = require("../../models/Chat");

const PRESENCE_WRITE_INTERVAL_MS = 30_000;
const lastSeenWrites = new Map();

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
  const localRoom = io.sockets?.adapter?.rooms?.get("user:" + id);
  if (localRoom?.size) return true;
  const sockets = await io.in("user:" + id).fetchSockets();
  return sockets.length > 0;
}
async function hasOnlineSockets(io, ids) {
  const uniqueIds = [...new Set(ids.map(String))];

  if (!io || !uniqueIds.length) return new Set();

  const onlineIds = new Set();

  // Check locally connected sockets first
  for (const id of uniqueIds) {
    const room = io.sockets?.adapter?.rooms?.get("user:" + id);
    if (room?.size) onlineIds.add(id);
  }

  const remainingIds = uniqueIds.filter((id) => !onlineIds.has(id));

  if (!remainingIds.length) return onlineIds;

  // Fetch sockets for all remaining users in one operation
  const sockets = await io
    .in(remainingIds.map((id) => "user:" + id))
    .fetchSockets();

  for (const socket of sockets) {
    for (const id of remainingIds) {
      if (socket.rooms?.has("user:" + id)) {
        onlineIds.add(id);
      }
    }
  }

  return onlineIds;
}
async function visiblePresenceForTargets(io, viewer, targets = []) {
  const viewerId = viewer?._id || viewer;
  const viewerBlocked = new Set(
    (viewer?.blockedUsers || []).map((id) => String(id))
  );

  const validTargets = targets.filter(Boolean);

  const onlineIds = await hasOnlineSockets(
    io,
    validTargets
      .filter((target) => target.privacy?.onlineStatus !== false)
      .map((target) => target._id)
  );

  return targets.map((target) => {
    if (!target) {
      return { online: false, lastSeenAt: null };
    }

    const blocked =
      viewerBlocked.has(String(target._id)) ||
      (target.blockedUsers || []).some(
        (id) => String(id) === String(viewerId)
      );

    if (blocked) {
      return { online: false, lastSeenAt: null };
    }

    return {
      online:
        target.privacy?.onlineStatus !== false &&
        onlineIds.has(String(target._id)),
      lastSeenAt:
        target.privacy?.lastSeen !== false
          ? target.lastSeenAt || null
          : null
    };
  });
}

async function blockedPairIds(viewerId, candidateIds) {
  const ids = [...new Set((candidateIds || []).map(userId).filter(Boolean))].filter((id) => id !== String(viewerId));
  if (!ids.length) return new Set();
  const [viewer, candidates] = await Promise.all([
    User.findById(viewerId).select("blockedUsers").lean(),
    User.find({ _id: { $in: ids } }).select("blockedUsers").lean()
  ]);
  const mine = new Set((viewer?.blockedUsers || []).map((id) => String(id)));
  return new Set(
    candidates
      .filter((candidate) => mine.has(String(candidate._id)) || (candidate.blockedUsers || []).some((id) => String(id) === String(viewerId)))
      .map((candidate) => String(candidate._id))
  );
}

async function visiblePresence(io, viewerId, target) {
  let viewer = viewerId && typeof viewerId === "object" && viewerId._id ? viewerId : null;
  if (!viewer) viewer = await User.findById(viewerId).select("_id blockedUsers").lean();
  return (await visiblePresenceForTargets(io, viewer, [target]))[0] || { online: false, lastSeenAt: null };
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
  const values = await visiblePresenceForTargets(io, viewer, targets);
  for (const [index, target] of targets.entries()) {
    const value = values[index];
    io.to("user:" + viewerId).emit("presence", { userId: target._id, ...value });
  }
}

async function touchLastSeen(id, { force = false } = {}) {
  if (!id) return null;
  const key = String(id);
  const lastSeenAt = new Date();
  const previous = lastSeenWrites.get(key);
  if (!force && previous && lastSeenAt.getTime() - previous.getTime() < PRESENCE_WRITE_INTERVAL_MS) return previous;
  await User.updateOne({ _id: id, deletedAt: null, deactivatedAt: null }, { $set: { lastSeenAt } });
  lastSeenWrites.set(key, lastSeenAt);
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

module.exports = { userId, readableReceiptUsers, filterReadBy, blockedPairIds, visiblePresence, visiblePresenceForTargets, hasOnlineSocket, hasOnlineSockets, broadcastPresence, sendPresenceSnapshot, touchLastSeen, broadcastReadReceiptPreference };
