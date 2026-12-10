const express = require("express");
const Notification = require("../../models/Notification");
const User = require("../../models/User");
const Friendship = require("../../models/Friendship");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { objectId, pagination, validationError, plainObject, enumValue, booleanValue, dateValue } = require("../middleware/validation");
const { notificationPayloadFor, notificationPayloads, friendRequestState } = require("../services/notifications");
const { emitFriendshipUpdated } = require("../services/friendships");

const router = express.Router();
const NOTIFICATION_KINDS = ["activity", "acknowledgement", "message", "invite", "reaction", "system"];

function userNotificationQuery(req, extra = {}) {
  const query = { ...extra, user: req.auth.user._id };
  const blocked = req.auth.user.blockedUsers || [];
  if (blocked.length) query.actor = { $nin: blocked };
  return query;
}

function unreadCount(req) {
  return Notification.countDocuments(userNotificationQuery(req, { deletedAt: null, readAt: null }));
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function emit(req, event, payload) {
  req.app.get("io")?.to("user:" + req.auth.user._id).emit(event, payload);
}

router.use(requireDatabase, authenticate);

router.get("/", async (req, res) => {
  const { limit, cursor } = pagination(req.query);
  const query = userNotificationQuery(req, { deletedAt: null });
  if (req.query.kind) query.kind = enumValue(String(req.query.kind), "Notification kind", NOTIFICATION_KINDS);
  if (req.query.search) {
    const search = escapeRegExp(String(req.query.search).slice(0, 80));
    query.$or = [{ title: { $regex: search, $options: "i" } }, { body: { $regex: search, $options: "i" } }];
  }
  if (cursor) query.createdAt = { $lt: dateValue(cursor, "Cursor") };
  const rows = await Notification.find(query).sort({ createdAt: -1 }).limit(limit + 1).populate("actor", "name avatarUrl").lean();
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  res.json({ data: { items: await notificationPayloads(items, req.auth.user._id), nextCursor: hasMore ? items[items.length - 1].createdAt.toISOString() : null } });
});

router.get("/unread-count", async (req, res) => {
  const count = await unreadCount(req);
  res.json({ data: { count } });
});

router.patch("/preferences", async (req, res) => {
  const body = plainObject(req.body || {}, "Notification preferences");
  const allowed = ["inApp", "email", "dailyNudge", "feelings", "messages", "friendRequests", "reactions"];
  const set = {};
  for (const key of allowed) if (body[key] !== undefined) set[`notificationPreferences.${key}`] = booleanValue(body[key], key);
  if (!Object.keys(set).length) throw validationError("At least one notification preference is required.");
  const user = await User.findByIdAndUpdate(req.auth.user._id, { $set: set }, { new: true, runValidators: true });
  res.json({ data: { notificationPreferences: user.notificationPreferences } });
});

router.post("/mute", async (req, res) => {
  const durations = { "30m": 30 * 60 * 1000, "1h": 60 * 60 * 1000, "8h": 8 * 60 * 60 * 1000, "24h": 24 * 60 * 60 * 1000, today: 24 * 60 * 60 * 1000, forever: null };
  const body = plainObject(req.body || {}, "Mute settings");
  const value = body.duration || "1h";
  if (!(value in durations)) throw validationError("Mute duration is invalid.");
  const until = durations[value] === null ? null : new Date(Date.now() + durations[value]);
  const user = await User.findByIdAndUpdate(req.auth.user._id, { $set: { "notificationPreferences.muteUntil": until, "notificationPreferences.muteLabel": value } }, { new: true });
  res.json({ data: { muteUntil: user.notificationPreferences.muteUntil, muteLabel: user.notificationPreferences.muteLabel } });
});

router.post("/unmute", async (req, res) => {
  await User.findByIdAndUpdate(req.auth.user._id, { $set: { "notificationPreferences.muteUntil": null, "notificationPreferences.muteLabel": null } });
  res.json({ data: { ok: true } });
});

router.patch("/read-all", async (req, res) => {
  await Notification.updateMany(userNotificationQuery(req, { deletedAt: null, readAt: null }), { $set: { readAt: new Date() } });
  emit(req, "notifications:unread-count", { count: 0 });
  res.json({ data: { ok: true } });
});

router.post("/bulk", async (req, res) => {
  const body = plainObject(req.body || {}, "Bulk notification request");
  const action = body.action;
  const ids = Array.isArray(body.ids) ? body.ids.map((id) => objectId(id, "Notification id")) : [];
  if (!ids.length || !["read", "unread", "delete", "restore"].includes(action)) throw validationError("Bulk notification action is invalid.");
  const update = action === "read" ? { readAt: new Date() } : action === "unread" ? { readAt: null } : action === "delete" ? { deletedAt: new Date(), undoExpiresAt: new Date(Date.now() + 30 * 1000) } : { deletedAt: null, undoExpiresAt: null };
  await Notification.updateMany(userNotificationQuery(req, { _id: { $in: ids } }), { $set: update });
  emit(req, "notifications:changed", { action, ids });
  emit(req, "notifications:unread-count", { count: await unreadCount(req) });
  res.json({ data: { ok: true } });
});

router.patch("/:id/read", async (req, res) => updateRead(req, res, new Date()));
router.patch("/:id/unread", async (req, res) => updateRead(req, res, null));

async function updateRead(req, res, readAt) {
  const item = await Notification.findOneAndUpdate(userNotificationQuery(req, { _id: objectId(req.params.id, "Notification id"), deletedAt: null }), { $set: { readAt } }, { new: true }).populate("actor", "name avatarUrl");
  if (!item) return res.status(404).json({ error: { code: "NOTIFICATION_NOT_FOUND", message: "Notification not found." } });
  emit(req, "notifications:unread-count", { count: await unreadCount(req) });
  res.json({ data: await notificationPayloadFor(item, req.auth.user._id) });
}

router.delete("/", async (req, res) => {
  await Notification.updateMany(userNotificationQuery(req, { deletedAt: null }), { $set: { deletedAt: new Date(), undoExpiresAt: new Date(Date.now() + 30 * 1000) } });
  emit(req, "notifications:changed", { action: "delete-all" });
  emit(req, "notifications:unread-count", { count: 0 });
  res.json({ data: { ok: true } });
});

router.delete("/:id", async (req, res) => {
  const item = await Notification.findOneAndUpdate(userNotificationQuery(req, { _id: objectId(req.params.id, "Notification id"), deletedAt: null }), { $set: { deletedAt: new Date(), undoExpiresAt: new Date(Date.now() + 30 * 1000) } }, { new: true });
  if (!item) return res.status(404).json({ error: { code: "NOTIFICATION_NOT_FOUND", message: "Notification not found." } });
  emit(req, "notifications:changed", { action: "delete", id: item._id });
  emit(req, "notifications:unread-count", { count: await unreadCount(req) });
  res.json({ data: { id: item._id, undoExpiresAt: item.undoExpiresAt } });
});

router.post("/:id/restore", async (req, res) => {
  const item = await Notification.findOne(userNotificationQuery(req, { _id: objectId(req.params.id, "Notification id") }));
  if (!item || !item.deletedAt || (item.undoExpiresAt && item.undoExpiresAt < new Date())) return res.status(410).json({ error: { code: "UNDO_EXPIRED", message: "This notification can no longer be restored." } });
  item.deletedAt = null;
  item.undoExpiresAt = null;
  await item.save();
  emit(req, "notifications:changed", { action: "restore", id: item._id });
  emit(req, "notifications:unread-count", { count: await unreadCount(req) });
  res.json({ data: await notificationPayloadFor(item, req.auth.user._id) });
});

router.post("/:id/request", async (req, res) => {
  const body = plainObject(req.body || {}, "Friend request action");
  const action = body.action;
  if (!["accept", "decline"].includes(action)) throw validationError("Friend request action is invalid.");
  const notification = await Notification.findOne(userNotificationQuery(req, { _id: objectId(req.params.id, "Notification id"), kind: "invite", deletedAt: null }));
  if (!notification) return res.status(404).json({ error: { code: "NOTIFICATION_NOT_FOUND", message: "Friend request not found." } });
  const expectedVersion = Number(notification.metadata?.requestVersion);
  const friendshipQuery = {
    _id: notification.entityId,
    $or: [{ userA: req.auth.user._id }, { userB: req.auth.user._id }],
    requestedBy: { $ne: req.auth.user._id },
    status: "pending"
  };
  if (Number.isInteger(expectedVersion)) friendshipQuery.requestVersion = expectedVersion;
  const friendship = await Friendship.findOneAndUpdate(friendshipQuery, { $set: { status: action === "accept" ? "accepted" : "declined", respondedAt: new Date() } }, { new: true, runValidators: true });
  if (!friendship) {
    const current = await Friendship.findById(notification.entityId).select("userA userB requestedBy status requestVersion updatedAt").lean();
    return res.status(409).json({ error: { code: "FRIEND_REQUEST_RESOLVED", message: "This friend request is no longer pending.", friendRequest: friendRequestState(notification, req.auth.user._id, current) } });
  }
  const updatedNotification = await Notification.findOneAndUpdate(userNotificationQuery(req, { _id: notification._id, deletedAt: null }), { $set: { readAt: new Date() } }, { new: true }).populate("actor", "name avatarUrl");
  emit(req, "notification:updated", { notification: await notificationPayloadFor(updatedNotification || notification, req.auth.user._id) });
  emit(req, "notifications:changed", { action: "request", id: notification._id, status: friendship.status });
  emit(req, "notifications:unread-count", { count: await unreadCount(req) });
  emitFriendshipUpdated(req.app, friendship, "friend-request-" + action);
  const requester = await User.findById(friendship.requestedBy);
  if (requester) {
    const { createNotification } = require("../services/notifications");
    const outcome = action === "accept" ? "accepted" : "declined";
    await createNotification({ app: req.app, user: requester, actor: req.auth.user, kind: "invite", entityId: friendship._id, title: "Friend request " + outcome, body: req.auth.user.name + " " + outcome + " your friend request.", dedupeKey: `friend-${outcome}:${friendship._id}:${friendship.requestVersion || 1}`, metadata: { requestType: outcome, requestVersion: friendship.requestVersion || 1 } });
  }
  res.json({ data: { status: friendship.status, friendRequest: friendRequestState(notification, req.auth.user._id, friendship) } });
});

module.exports = router;
