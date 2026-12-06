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

module.exports = { friendshipParticipants, friendshipPayload, emitFriendshipUpdated };
