const express = require("express");
const Activity = require("../../models/Activity");
const User = require("../../models/User");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { objectId, pagination, requireString, enumValue, dateValue } = require("../middleware/validation");
const { canInteract, isBlocked } = require("../services/privacy");
const { createNotification } = require("../services/notifications");
const { assertOwnedAttachment } = require("../services/image-storage");
const { getActivityStats, recalculateEmotionIndex } = require("../services/activity-stats");
const { EDIT_WINDOW_MS, canEditActivity } = require("../services/activity-policy");

const router = express.Router();
const EMOTIONS = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];
const EMOTION_KEYS = { love: "Love", gratitude: "Gratitude", apology: "Apology", appreciation: "Appreciation", mindfulness: "Mindfulness", thanks: "Thank You" };
const ACTIVITY_TOMBSTONE_EMOTION = "Deleted";
const ACTIVITY_TOMBSTONE_MESSAGE = "This feeling is no longer available.";

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function emotion(value) {
  const result = EMOTION_KEYS[value] || value;
  return enumValue(result, "Emotion", EMOTIONS);
}

function payload(item, viewerId) {
  const deleted = Boolean(item.deletedAt);
  return {
    id: item._id,
    sender: item.sender ? { id: item.sender._id, name: item.sender.name, avatarUrl: item.sender.avatarUrl } : item.sender,
    recipient: item.recipient ? { id: item.recipient._id, name: item.recipient.name, avatarUrl: item.recipient.avatarUrl } : item.recipient,
    emotion: deleted ? ACTIVITY_TOMBSTONE_EMOTION : item.emotion,
    message: deleted ? ACTIVITY_TOMBSTONE_MESSAGE : item.message,
    attachment: deleted ? null : item.attachment,
    acknowledgedAt: item.acknowledgedAt,
    editedAt: item.editedAt,
    reciprocates: item.reciprocates,
    createdAt: item.createdAt,
    deletedAt: item.deletedAt || null,
    isDeleted: deleted,
    isSaved: !deleted && viewerId ? (item.savedBy || []).some((entry) => String(entry.user?._id || entry.user) === String(viewerId)) : false
  };
}

function rejectDeletedActivity(res) {
  return res.status(410).json({
    error: {
      code: "ACTIVITY_DELETED",
      message: "This feeling is no longer available."
    }
  });
}

function activityCursor(value) {
  try {
    const parsed = JSON.parse(Buffer.from(String(value), "base64url").toString("utf8"));
    if (!parsed?.createdAt || !parsed?.id) throw new Error("legacy cursor");
    return { createdAt: dateValue(parsed.createdAt, "Cursor"), id: objectId(parsed.id, "Cursor") };
  } catch {
    return { createdAt: dateValue(value, "Cursor"), id: null };
  }
}

function activityCursorValue(item) {
  return Buffer.from(JSON.stringify({ createdAt: item.createdAt.toISOString(), id: String(item._id) })).toString("base64url");
}

async function notifyActivity(args) {
  try {
    await createNotification(args);
  } catch (error) {
    console.warn(JSON.stringify({
      level: "warn",
      event: "activity.notification_failed",
      code: typeof error?.code === "string" && /^[A-Z0-9_]{1,60}$/.test(error.code) ? error.code : "NOTIFICATION_FAILED"
    }));
  }
}

async function emitActivityEvent(req, event, item) {
  const io = req.app.get("io");
  if (!io || !item?._id) return;
  const populated = item.sender?.name && item.recipient?.name
    ? item
    : await Activity.findById(item._id).populate("sender recipient", "name avatarUrl");
  if (!populated) return;
  const userIds = [...new Set([String(populated.sender?._id || populated.sender), String(populated.recipient?._id || populated.recipient)])];
  for (const userId of userIds) io.to("user:" + userId).emit(event, payload(populated, userId));
}

router.use(requireDatabase, authenticate);

router.get("/stats", async (req, res) => {
  res.json({ data: await getActivityStats(req.auth.user._id, req.query.timezone || "UTC") });
});

router.get("/", async (req, res) => {
  const { limit, cursor } = pagination(req.query);
  const query = { $or: [{ sender: req.auth.user._id }, { recipient: req.auth.user._id }] };
  if (req.query.direction === "sent") query.$or = [{ sender: req.auth.user._id }];
  if (req.query.direction === "received") query.$or = [{ recipient: req.auth.user._id }];
  if (req.query.saved === "true") query["savedBy.user"] = req.auth.user._id;
  if (req.query.emotion) query.emotion = emotion(req.query.emotion);
  if (req.query.userId) {
    const userId = objectId(req.query.userId, "User id");
    const participantFilter = { $or: [{ sender: req.auth.user._id, recipient: userId }, { sender: userId, recipient: req.auth.user._id }] };
    query.$and = [...(query.$or ? [{ $or: query.$or }] : []), participantFilter];
    delete query.$or;
  }
  if (req.query.search) query.message = { $regex: escapeRegExp(String(req.query.search).slice(0, 80)), $options: "i" };
  if (req.query.from || req.query.to) query.createdAt = {}; 
  if (req.query.from) query.createdAt.$gte = dateValue(req.query.from, "From date");
  if (req.query.to) {
    const end = dateValue(req.query.to, "To date");
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(req.query.to))) end.setHours(23, 59, 59, 999);
    query.createdAt.$lte = end;
  }
  if (cursor) {
    const parsed = activityCursor(cursor);
    const cursorFilter = parsed.id
      ? { $or: [{ createdAt: { $lt: parsed.createdAt } }, { createdAt: parsed.createdAt, _id: { $lt: parsed.id } }] }
      : { createdAt: { $lt: parsed.createdAt } };
    query.$and = [...(query.$and || []), cursorFilter];
  }
  const rows = await Activity.find(query).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).populate("sender recipient", "name avatarUrl").lean();
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  res.json({ data: { items: items.map((item) => payload(item, req.auth.user._id)), nextCursor: hasMore ? activityCursorValue(items[items.length - 1]) : null } });
});

router.post("/:id/save", async (req, res) => {
  const id = objectId(req.params.id, "Feeling id");
  const item = await Activity.findOne({ _id: id, $or: [{ sender: req.auth.user._id }, { recipient: req.auth.user._id }] });
  if (!item) return res.status(404).json({ error: { code: "ACTIVITY_NOT_FOUND", message: "Feeling not found." } });
  if (item.deletedAt) return rejectDeletedActivity(res);
  const saved = item.savedBy.some((entry) => String(entry.user) === String(req.auth.user._id));
  if (saved) item.savedBy = item.savedBy.filter((entry) => String(entry.user) !== String(req.auth.user._id));
  else if (!item.savedBy.some((entry) => String(entry.user) === String(req.auth.user._id))) item.savedBy.push({ user: req.auth.user._id, savedAt: new Date() });
  await item.save();
  const isSaved = !saved;
  req.app.get("io")?.to("user:" + req.auth.user._id).emit("activity:saved", { id: item._id, activityId: item._id, userId: req.auth.user._id, isSaved });
  res.json({ data: { id: item._id, isSaved } });
});

router.post("/", async (req, res) => {
  const recipientId = objectId(req.body.recipientId || req.body.recipient, "Recipient id");
  const recipient = await User.findOne({ _id: recipientId, deletedAt: null, deactivatedAt: null });
  if (!recipient) return res.status(404).json({ error: { code: "RECIPIENT_NOT_FOUND", message: "Recipient not found." } });
  if (!(await canInteract(req.auth.user, recipient, "whoCanSendFeelings"))) return res.status(403).json({ error: { code: "FEELING_NOT_ALLOWED", message: "This person is not accepting feelings from you." } });
  const clientId = req.body.clientId === undefined ? undefined : requireString(req.body.clientId, "Client id", { max: 100 });
  if (clientId) {
    const existing = await Activity.findOne({ sender: req.auth.user._id, recipient: recipient._id, clientId }).populate("sender recipient", "name avatarUrl");
    if (existing) return res.status(200).json({ data: payload(existing, req.auth.user._id) });
  }
  const attachment = req.body.attachment ? await assertOwnedAttachment({ url: req.body.attachment.url, userId: req.auth.user._id, purpose: "activity" }) : undefined;
  let item;
  try {
    item = await Activity.create({ sender: req.auth.user._id, recipient: recipient._id, clientId, emotion: emotion(req.body.emotion), message: requireString(req.body.message, "Message", { max: 1200 }), attachment });
  } catch (error) {
    if (error.code !== 11000 || !clientId) throw error;
    const raced = await Activity.findOne({ sender: req.auth.user._id, recipient: recipient._id, clientId }).populate("sender recipient", "name avatarUrl");
    if (raced) return res.status(200).json({ data: payload(raced, req.auth.user._id) });
    throw error;
  }
  const populated = await Activity.findById(item._id).populate("sender recipient", "name avatarUrl");
  await Promise.all([recalculateEmotionIndex(req.auth.user._id), recalculateEmotionIndex(recipient._id)]);
  await notifyActivity({ app: req.app, user: recipient, actor: req.auth.user, kind: "activity", entityId: item._id, dedupeKey: "activity:" + item._id, title: "A feeling for you", body: req.auth.user.name + " sent you a " + item.emotion.toLowerCase() + " feeling." });
  await emitActivityEvent(req, "activity:new", populated);
  res.status(201).json({ data: payload(populated, req.auth.user._id) });
});

router.get("/:id", async (req, res) => {
  const item = await Activity.findOne({ _id: objectId(req.params.id), $or: [{ sender: req.auth.user._id }, { recipient: req.auth.user._id }] }).populate("sender recipient", "name avatarUrl");
  if (!item) return res.status(404).json({ error: { code: "ACTIVITY_NOT_FOUND", message: "Feeling not found." } });
  res.json({ data: payload(item, req.auth.user._id) });
});

router.post("/:id/acknowledge", async (req, res) => {
  const item = await Activity.findOne({ _id: objectId(req.params.id), recipient: req.auth.user._id });
  if (!item) return res.status(404).json({ error: { code: "ACTIVITY_NOT_FOUND", message: "Feeling not found." } });
  if (item.deletedAt) return rejectDeletedActivity(res);
  if (!item.acknowledgedAt) {
    item.acknowledgedAt = new Date();
    await item.save();
    await recalculateEmotionIndex(req.auth.user._id);
    const sender = await User.findById(item.sender);
    if (sender) await notifyActivity({ app: req.app, user: sender, actor: req.auth.user, kind: "acknowledgement", entityId: item._id, dedupeKey: "acknowledgement:" + item._id, title: "Your feeling was acknowledged", body: req.auth.user.name + " acknowledged your feeling." });
  }
  await emitActivityEvent(req, "activity:updated", item);
  res.json({ data: { id: item._id, acknowledgedAt: item.acknowledgedAt } });
});

router.patch("/:id", async (req, res) => {
  const item = await Activity.findOne({ _id: objectId(req.params.id), sender: req.auth.user._id });
  if (!item) return res.status(404).json({ error: { code: "ACTIVITY_NOT_FOUND", message: "Feeling not found." } });
  if (item.deletedAt) return rejectDeletedActivity(res);
  if (!canEditActivity(item, req.auth.user._id)) return res.status(409).json({ error: { code: "FEELING_EDIT_EXPIRED", message: `Feelings can only be edited for ${EDIT_WINDOW_MS / 60000} minutes.` } });
  if (req.body.message !== undefined) item.message = requireString(req.body.message, "Message", { max: 1200 });
  item.editedAt = new Date();
  await item.save();
  const populated = await Activity.findById(item._id).populate("sender recipient", "name avatarUrl");
  const recipient = await User.findOne({ _id: item.recipient, deletedAt: null, deactivatedAt: null }).select("blockedUsers notificationPreferences");
  if (recipient) {
    await notifyActivity({
      app: req.app,
      user: recipient,
      actor: req.auth.user,
      kind: "activity",
      entityId: item._id,
      dedupeKey: "activity-edited:" + item._id + ":" + item.editedAt.getTime(),
      title: "A feeling was edited",
      body: req.auth.user.name + " edited a feeling sent to you."
    });
  }
  await emitActivityEvent(req, "activity:updated", populated);
  res.json({ data: payload(populated, req.auth.user._id) });
});

router.delete("/:id", async (req, res) => {
  const item = await Activity.findOne({ _id: objectId(req.params.id), sender: req.auth.user._id }).populate("sender recipient", "name avatarUrl");
  if (!item) return res.status(404).json({ error: { code: "ACTIVITY_NOT_FOUND", message: "Feeling not found." } });
  if (item.deletedAt) return res.json({ data: { id: item._id, deleted: true } });
  // Soft-delete so the recipient keeps a tombstone instead of their copy
  // silently vanishing, and notify them that the feeling was withdrawn.
  item.deletedAt = new Date();
  item.emotion = ACTIVITY_TOMBSTONE_EMOTION;
  await item.save();
  await Promise.all([recalculateEmotionIndex(item.sender?._id || item.sender), recalculateEmotionIndex(item.recipient?._id || item.recipient)]);
  const recipient = await User.findOne({ _id: item.recipient?._id || item.recipient, deletedAt: null, deactivatedAt: null }).select("blockedUsers notificationPreferences");
  if (recipient && String(recipient._id) !== String(req.auth.user._id)) {
    await notifyActivity({
      app: req.app,
      user: recipient,
      actor: req.auth.user,
      kind: "activity",
      entityId: item._id,
      dedupeKey: "activity-deleted:" + item._id,
      title: "A feeling was removed",
      body: req.auth.user.name + " removed a feeling sent to you."
    });
  }
  await emitActivityEvent(req, "activity:updated", item);
  res.json({ data: { id: item._id, deleted: true } });
});

router.post("/:id/reciprocate", async (req, res) => {
  const original = await Activity.findOne({ _id: objectId(req.params.id), recipient: req.auth.user._id });
  if (!original) return res.status(404).json({ error: { code: "ACTIVITY_NOT_FOUND", message: "Feeling not found." } });
  if (original.deletedAt) return rejectDeletedActivity(res);
  const sender = await User.findOne({ _id: original.sender, deletedAt: null, deactivatedAt: null });
  if (!sender || isBlocked(req.auth.user, sender._id) || !(await canInteract(req.auth.user, sender, "whoCanSendFeelings"))) return res.status(403).json({ error: { code: "FEELING_NOT_ALLOWED", message: "This feeling cannot be reciprocated." } });
  const reciprocal = await Activity.create({ sender: req.auth.user._id, recipient: sender._id, emotion: emotion(req.body.emotion || original.emotion), message: requireString(req.body.message || "Returning the feeling.", "Message", { max: 1200 }), reciprocates: original._id });
  const populated = await Activity.findById(reciprocal._id).populate("sender recipient", "name avatarUrl");
  await notifyActivity({ app: req.app, user: sender, actor: req.auth.user, kind: "reaction", entityId: reciprocal._id, dedupeKey: "reaction:" + reciprocal._id, title: "A feeling back", body: req.auth.user.name + " sent a feeling back." });
  await emitActivityEvent(req, "activity:new", populated);
  res.status(201).json({ data: payload(populated, req.auth.user._id) });
});

module.exports = router;
