const Friendship = require("../../models/Friendship");
const User = require("../../models/User");

function id(value) {
  return String(value?._id || value || "");
}

function blocked(user, otherId) {
  return (user?.blockedUsers || []).some((blockedId) => id(blockedId) === otherId);
}

async function getMutualFriendsByTarget(viewer, targets = []) {
  const viewerId = id(viewer);
  const targetById = new Map(
    targets
      .filter(Boolean)
      .map((target) => [id(target), target])
      .filter(([targetId]) => targetId)
  );
  const results = new Map([...targetById.keys()].map((targetId) => [targetId, []]));
  const eligibleTargets = [...targetById.entries()].filter(([targetId, target]) =>
    targetId !== viewerId &&
    !target.deletedAt &&
    !target.deactivatedAt &&
    !blocked(viewer, targetId) &&
    !blocked(target, viewerId)
  );
  if (!viewerId || !eligibleTargets.length) return results;

  const targetIds = eligibleTargets.map(([targetId]) => targetId);
  const friendships = await Friendship.find({
    status: "accepted",
    $or: [
      { userA: viewerId },
      { userB: viewerId },
      { userA: { $in: targetIds } },
      { userB: { $in: targetIds } }
    ]
  }).select("userA userB").lean();

  const viewerFriends = new Set();
  const friendsByTarget = new Map(targetIds.map((targetId) => [targetId, new Set()]));
  for (const friendship of friendships) {
    const userA = id(friendship.userA);
    const userB = id(friendship.userB);
    if (userA === viewerId) viewerFriends.add(userB);
    if (userB === viewerId) viewerFriends.add(userA);
    if (friendsByTarget.has(userA)) friendsByTarget.get(userA).add(userB);
    if (friendsByTarget.has(userB)) friendsByTarget.get(userB).add(userA);
  }

  const commonIds = new Set();
  for (const targetId of targetIds) {
    for (const friendId of friendsByTarget.get(targetId)) {
      if (friendId !== viewerId && friendId !== targetId && viewerFriends.has(friendId)) commonIds.add(friendId);
    }
  }
  if (!commonIds.size) return results;

  const mutualUsers = await User.find({
    _id: { $in: [...commonIds] },
    deletedAt: null,
    deactivatedAt: null
  }).select("_id name story avatarUrl coverUrl favoriteEmotion status privacy blockedUsers createdAt").lean();
  const mutualById = new Map(mutualUsers.map((user) => [id(user), user]));
  const viewerBlocked = new Set((viewer?.blockedUsers || []).map(id));

  for (const [targetId, target] of eligibleTargets) {
    const targetBlocked = new Set((target.blockedUsers || []).map(id));
    const visibleMutuals = [];
    for (const friendId of friendsByTarget.get(targetId)) {
      if (!viewerFriends.has(friendId) || friendId === viewerId || friendId === targetId) continue;
      if (viewerBlocked.has(friendId) || targetBlocked.has(friendId)) continue;
      const friend = mutualById.get(friendId);
      if (!friend || blocked(friend, viewerId) || blocked(friend, targetId)) continue;
      const visibility = friend.privacy?.profileVisibility || "friends";
      if (visibility !== "everyone" && visibility !== "friends") continue;
      visibleMutuals.push(friend);
    }
    results.set(targetId, visibleMutuals);
  }
  return results;
}

async function getMutualFriends(viewer, target) {
  if (!target) return [];
  const targetId = id(target);
  const results = await getMutualFriendsByTarget(viewer, [target]);
  return results.get(targetId) || [];
}

function friendshipParticipants(friendship) {
  return [...new Set([friendship?.userA, friendship?.userB].filter(Boolean).map((value) => String(value?._id || value)))];
}

function friendshipPayload(friendship) {
  return {
    friendshipId: friendship._id,
    status: friendship.status,
    requestVersion: friendship.requestVersion || 1
  };
}

function emitFriendshipUpdated(app, friendship, notificationAction = "friendship-updated") {
  const io = app?.get("io");
  if (!io || !friendship) return;
  const payload = friendshipPayload(friendship);
  for (const participantId of friendshipParticipants(friendship)) {
    io.to("user:" + participantId).emit("friendship:updated", payload);
    io.to("user:" + participantId).emit("notifications:changed", {
      action: notificationAction,
      friendshipId: friendship._id
    });
  }
}

module.exports = {
  friendshipParticipants,
  friendshipPayload,
  emitFriendshipUpdated,
  getMutualFriends,
  getMutualFriendsByTarget
};
