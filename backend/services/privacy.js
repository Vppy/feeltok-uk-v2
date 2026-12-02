const Friendship = require("../../models/Friendship");

function pair(userA, userB) {
  return String(userA) < String(userB) ? { userA, userB } : { userA: userB, userB: userA };
}

async function friendshipBetween(userA, userB) {
  return Friendship.findOne({ $or: [{ userA, userB }, { userA: userB, userB: userA }] });
}

async function areFriends(userA, userB) {
  const friendship = await friendshipBetween(userA, userB);
  return friendship?.status === "accepted";
}

function isBlocked(user, otherId) {
  return (user.blockedUsers || []).some((id) => String(id) === String(otherId));
}

async function canInteract(sender, recipient, setting) {
  if (isBlocked(sender, recipient._id) || isBlocked(recipient, sender._id)) return false;
  const value = recipient.privacy?.[setting] || "everyone";
  if (value === "everyone") return true;
  if (value === "no-one") return false;
  return areFriends(sender._id, recipient._id);
}

async function profileCanBeSeen(viewer, user) {
  if (String(viewer?._id) === String(user._id)) return true;
  if (user.privacy?.profileVisibility === "private") return false;
  if (user.privacy?.profileVisibility === "everyone") return true;
  return Boolean(viewer && user._id && await areFriends(viewer._id, user._id));
}

module.exports = { pair, friendshipBetween, areFriends, isBlocked, canInteract, profileCanBeSeen };
