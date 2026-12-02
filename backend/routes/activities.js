const express = require("express");
const Activity = require("../../models/Activity");
const User = require("../../models/User");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { objectId, pagination, requireString, enumValue, dateValue } = require("../middleware/validation");
const { canInteract, isBlocked } = require("../services/privacy");
const { createNotification } = require("../services/notifications");

const router = express.Router();
const EMOTIONS = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];
const EMOTION_KEYS = { love: "Love", gratitude: "Gratitude", apology: "Apology", appreciation: "Appreciation", mindfulness: "Mindfulness", thanks: "Thank You" };

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function emotion(value) {
  const result = EMOTION_KEYS[value] || value;
  return enumValue(result, "Emotion", EMOTIONS);
}

function payload(item) {
  return {
    id: item._id,
    sender: item.sender ? { id: item.sender._id, name: item.sender.name, avatarUrl: item.sender.avatarUrl } : item.sender,
    recipient: item.recipient ? { id: item.recipient._id, name: item.recipient.name, avatarUrl: item.recipient.avatarUrl } : item.recipient,
    emotion: item.emotion,
    message: item.message,
    attachment: item.attachment,
    acknowledgedAt: item.acknowledgedAt,
    reciprocates: item.reciprocates,
    createdAt: item.createdAt
  };
}

router.use(requireDatabase, authenticate);

router.get("/stats", async (req, res) => {
  const since = new Date();
  since.setDate(1);
  const [sent, received, monthlySent, monthlyReceived, distributionFacet] = await Promise.all([
    Activity.countDocuments({ sender: req.auth.user._id }),
    Activity.countDocuments({ recipient: req.auth.user._id }),
    Activity.countDocuments({ sender: req.auth.user._id, createdAt: { $gte: since } }),
    Activity.countDocuments({ recipient: req.auth.user._id, createdAt: { $gte: since } }),
    Activity.aggregate([
      { $match: { $or: [{ sender: req.auth.user._id }, { recipient: req.auth.user._id }] } },
      { $facet: {
        overall: [{ $group: { _id: "$emotion", count: { $sum: 1 } } }],
        monthly: [{ $match: { createdAt: { $gte: since } } }, { $group: { _id: "$emotion", count: { $sum: 1 } } }],
        sentAllTime: [{ $match: { sender: req.auth.user._id } }, { $group: { _id: "$emotion", count: { $sum: 1 } } }],
        sentMonthly: [{ $match: { sender: req.auth.user._id, createdAt: { $gte: since } } }, { $group: { _id: "$emotion", count: { $sum: 1 } } }],
        receivedAllTime: [{ $match: { recipient: req.auth.user._id } }, { $group: { _id: "$emotion", count: { $sum: 1 } } }],
        receivedMonthly: [{ $match: { recipient: req.auth.user._id, createdAt: { $gte: since } } }, { $group: { _id: "$emotion", count: { $sum: 1 } } }]
      } }
    ])
  ]);
  const facet = distributionFacet[0] || {};
  const distributionMap = (rows = []) => Object.fromEntries(rows.map((item) => [item._id, item.count]));
  res.json({ data: {
    monthly: { sent: monthlySent, received: monthlyReceived },
    allTime: { sent, received },
    distribution: distributionMap(facet.overall),
    distributions: {
      sent: { monthly: distributionMap(facet.sentMonthly), allTime: distributionMap(facet.sentAllTime) },
      received: { monthly: distributionMap(facet.receivedMonthly), allTime: distributionMap(facet.receivedAllTime) }
    }
  } });
});

router.get("/", async (req, res) => {
  const { limit, cursor } = pagination(req.query);
  const query = { $or: [{ sender: req.auth.user._id }, { recipient: req.auth.user._id }] };
  if (req.query.direction === "sent") query.$or = [{ sender: req.auth.user._id }];
  if (req.query.direction === "received") query.$or = [{ recipient: req.auth.user._id }];
  if (req.query.emotion) query.emotion = emotion(req.query.emotion);
  if (req.query.search) query.message = { $regex: escapeRegExp(String(req.query.search).slice(0, 80)), $options: "i" };
  if (req.query.from || req.query.to) query.createdAt = {}; 
  if (req.query.from) query.createdAt.$gte = dateValue(req.query.from, "From date");
  if (req.query.to) query.createdAt.$lte = dateValue(req.query.to, "To date");
  if (cursor) query.createdAt = { ...(query.createdAt || {}), $lt: dateValue(cursor, "Cursor") };
  const rows = await Activity.find(query).sort({ createdAt: -1 }).limit(limit + 1).populate("sender recipient", "name avatarUrl").lean();
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  res.json({ data: { items: items.map(payload), nextCursor: hasMore ? items[items.length - 1].createdAt.toISOString() : null } });
});

router.post("/", async (req, res) => {
  const recipientId = objectId(req.body.recipientId || req.body.recipient, "Recipient id");
  const recipient = await User.findOne({ _id: recipientId, deletedAt: null });
  if (!recipient) return res.status(404).json({ error: { code: "RECIPIENT_NOT_FOUND", message: "Recipient not found." } });
  if (!(await canInteract(req.auth.user, recipient, "whoCanSendFeelings"))) return res.status(403).json({ error: { code: "FEELING_NOT_ALLOWED", message: "This person is not accepting feelings from you." } });
  const item = await Activity.create({ sender: req.auth.user._id, recipient: recipient._id, emotion: emotion(req.body.emotion), message: requireString(req.body.message, "Message", { max: 1200 }), attachment: req.body.attachment });
  const populated = await Activity.findById(item._id).populate("sender recipient", "name avatarUrl");
  await createNotification({ app: req.app, user: recipient, actor: req.auth.user, kind: "activity", entityId: item._id, title: "A feeling for you", body: req.auth.user.name + " sent you a " + item.emotion.toLowerCase() + " feeling." });
  res.status(201).json({ data: payload(populated) });
});

router.get("/:id", async (req, res) => {
  const item = await Activity.findOne({ _id: objectId(req.params.id), $or: [{ sender: req.auth.user._id }, { recipient: req.auth.user._id }] }).populate("sender recipient", "name avatarUrl");
  if (!item) return res.status(404).json({ error: { code: "ACTIVITY_NOT_FOUND", message: "Feeling not found." } });
  res.json({ data: payload(item) });
});

router.post("/:id/acknowledge", async (req, res) => {
  const item = await Activity.findOne({ _id: objectId(req.params.id), recipient: req.auth.user._id });
  if (!item) return res.status(404).json({ error: { code: "ACTIVITY_NOT_FOUND", message: "Feeling not found." } });
  if (!item.acknowledgedAt) {
    item.acknowledgedAt = new Date();
    await item.save();
    const sender = await User.findById(item.sender);
    if (sender) await createNotification({ app: req.app, user: sender, actor: req.auth.user, kind: "acknowledgement", entityId: item._id, title: "Your feeling was acknowledged", body: req.auth.user.name + " acknowledged your feeling." });
  }
  res.json({ data: { id: item._id, acknowledgedAt: item.acknowledgedAt } });
});

router.post("/:id/reciprocate", async (req, res) => {
  const original = await Activity.findOne({ _id: objectId(req.params.id), recipient: req.auth.user._id });
  if (!original) return res.status(404).json({ error: { code: "ACTIVITY_NOT_FOUND", message: "Feeling not found." } });
  const sender = await User.findOne({ _id: original.sender, deletedAt: null });
  if (!sender || isBlocked(req.auth.user, sender._id) || !(await canInteract(req.auth.user, sender, "whoCanSendFeelings"))) return res.status(403).json({ error: { code: "FEELING_NOT_ALLOWED", message: "This feeling cannot be reciprocated." } });
  const reciprocal = await Activity.create({ sender: req.auth.user._id, recipient: sender._id, emotion: emotion(req.body.emotion || original.emotion), message: requireString(req.body.message || "Returning the feeling.", "Message", { max: 1200 }), reciprocates: original._id });
  const populated = await Activity.findById(reciprocal._id).populate("sender recipient", "name avatarUrl");
  await createNotification({ app: req.app, user: sender, actor: req.auth.user, kind: "reaction", entityId: reciprocal._id, title: "A feeling back", body: req.auth.user.name + " sent a feeling back." });
  res.status(201).json({ data: payload(populated) });
});

module.exports = router;
