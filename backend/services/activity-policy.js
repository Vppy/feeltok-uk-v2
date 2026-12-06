const EDIT_WINDOW_MS = 15 * 60 * 1000;

function isActivitySender(item, userId) {
  return String(item?.sender?._id || item?.sender) === String(userId);
}

function canEditActivity(item, userId, now = Date.now()) {
  if (!item || item.deletedAt || !isActivitySender(item, userId)) return false;
  const createdAt = new Date(item.createdAt).getTime();
  return Number.isFinite(createdAt) && createdAt >= now - EDIT_WINDOW_MS;
}

module.exports = { EDIT_WINDOW_MS, canEditActivity, isActivitySender };
