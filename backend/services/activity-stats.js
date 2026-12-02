const Activity = require("../../models/Activity");
const User = require("../../models/User");
const { validationError } = require("../middleware/validation");

function timezoneValue(value = "UTC") {
  if (typeof value !== "string" || value.length > 100) throw validationError("Time zone is invalid.");
  try { new Intl.DateTimeFormat("en-US", { timeZone: value }).format(); } catch { throw validationError("Time zone is invalid."); }
  return value;
}

function localParts(date, timezone) {
  return Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date).filter((part) => part.type !== "literal").map((part) => [part.type, Number(part.value)]));
}

function offsetMinutes(date, timezone) {
  const value = new Intl.DateTimeFormat("en-US", { timeZone: timezone, timeZoneName: "longOffset" }).formatToParts(date).find((part) => part.type === "timeZoneName")?.value || "GMT";
  const match = value.match(/^GMT(?:([+-])(\d{1,2})(?::(\d{2}))?)?$/);
  if (!match) return 0;
  return match[1] ? (match[1] === "+" ? 1 : -1) * (Number(match[2]) * 60 + Number(match[3] || 0)) : 0;
}

function localStartFromParts(parts, timezone) {
  const naive = Date.UTC(parts.year, parts.month - 1, parts.day);
  const firstOffset = offsetMinutes(new Date(naive), timezone);
  const correctedOffset = offsetMinutes(new Date(naive - firstOffset * 60 * 1000), timezone);
  return new Date(naive - correctedOffset * 60 * 1000);
}

function localDayStart(date, timezone) {
  return localStartFromParts(localParts(date, timezone), timezone);
}

function addLocalDays(parts, amount) {
  const value = new Date(Date.UTC(parts.year, parts.month - 1, parts.day) + amount * 24 * 60 * 60 * 1000);
  return { year: value.getUTCFullYear(), month: value.getUTCMonth() + 1, day: value.getUTCDate() };
}

function dateKey(date, timezone) {
  const parts = localParts(date, timezone);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

function emotionIndexValue({ sent = 0, received = 0, acknowledged = 0 }) {
  // The index is deliberately grounded in persisted engagement events: no baseline,
  // random uplift or client-only values. The ring's 0–100 range caps the count.
  return Math.min(100, Math.max(0, Number(sent) + Number(received) + Number(acknowledged)));
}

async function recalculateEmotionIndex(userId) {
  const [sent, received, acknowledged] = await Promise.all([
    Activity.countDocuments({ sender: userId, deletedAt: null }),
    Activity.countDocuments({ recipient: userId, deletedAt: null }),
    Activity.countDocuments({ recipient: userId, acknowledgedAt: { $ne: null }, deletedAt: null })
  ]);
  const emotionIndex = emotionIndexValue({ sent, received, acknowledged });
  await User.updateOne({ _id: userId, deletedAt: null, deactivatedAt: null }, { $set: { emotionIndex } });
  return emotionIndex;
}

async function getActivityStats(userId, requestedTimezone = "UTC") {
  const timezone = timezoneValue(requestedTimezone);
  const now = new Date();
  const today = localParts(now, timezone);
  const weekday = new Date(Date.UTC(today.year, today.month - 1, today.day)).getUTCDay();
  const weekStart = localStartFromParts(addLocalDays(today, -((weekday + 6) % 7)), timezone);
  const chartStart = localStartFromParts(addLocalDays(today, -6), timezone);
  const monthStart = localStartFromParts({ year: today.year, month: today.month, day: 1 }, timezone);
  const activityForUser = { deletedAt: null };
  const [sent, received, monthlySent, monthlyReceived, acknowledged, weeklySent, weeklyReceived, distributionFacet, dailyActivity] = await Promise.all([
    Activity.countDocuments({ sender: userId, ...activityForUser }),
    Activity.countDocuments({ recipient: userId, ...activityForUser }),
    Activity.countDocuments({ sender: userId, ...activityForUser, createdAt: { $gte: monthStart, $lt: now } }),
    Activity.countDocuments({ recipient: userId, ...activityForUser, createdAt: { $gte: monthStart, $lt: now } }),
    Activity.countDocuments({ recipient: userId, ...activityForUser, acknowledgedAt: { $ne: null } }),
    Activity.countDocuments({ sender: userId, ...activityForUser, createdAt: { $gte: weekStart, $lt: now } }),
    Activity.countDocuments({ recipient: userId, ...activityForUser, createdAt: { $gte: weekStart, $lt: now } }),
    Activity.aggregate([
      { $match: { deletedAt: null, $or: [{ sender: userId }, { recipient: userId }] } },
      { $facet: {
        overall: [{ $group: { _id: "$emotion", count: { $sum: 1 } } }],
        sentAllTime: [{ $match: { sender: userId } }, { $group: { _id: "$emotion", count: { $sum: 1 } } }],
        sentMonthly: [{ $match: { sender: userId, createdAt: { $gte: monthStart, $lt: now } } }, { $group: { _id: "$emotion", count: { $sum: 1 } } }],
        receivedAllTime: [{ $match: { recipient: userId } }, { $group: { _id: "$emotion", count: { $sum: 1 } } }],
        receivedMonthly: [{ $match: { recipient: userId, createdAt: { $gte: monthStart, $lt: now } } }, { $group: { _id: "$emotion", count: { $sum: 1 } } }]
      } }
    ]),
    Activity.aggregate([
      { $match: { deletedAt: null, createdAt: { $gte: chartStart, $lt: now }, $or: [{ sender: userId }, { recipient: userId }] } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone } }, sent: { $sum: { $cond: [{ $eq: ["$sender", userId] }, 1, 0] } }, received: { $sum: { $cond: [{ $eq: ["$recipient", userId] }, 1, 0] } } } },
      { $sort: { _id: 1 } }
    ])
  ]);
  const facet = distributionFacet[0] || {};
  const distributionMap = (rows = []) => Object.fromEntries(rows.map((item) => [item._id, item.count]));
  const emotionIndex = emotionIndexValue({ sent, received, acknowledged });
  await User.updateOne({ _id: userId, deletedAt: null, deactivatedAt: null }, { $set: { emotionIndex } });
  return {
    timezone,
    monthly: { sent: monthlySent, received: monthlyReceived },
    weekly: { sent: weeklySent, received: weeklyReceived },
    daily: dailyActivity,
    allTime: { sent, received, acknowledged },
    emotionIndex,
    distribution: distributionMap(facet.overall),
    distributions: {
      sent: { monthly: distributionMap(facet.sentMonthly), allTime: distributionMap(facet.sentAllTime) },
      received: { monthly: distributionMap(facet.receivedMonthly), allTime: distributionMap(facet.receivedAllTime) }
    },
    today: dateKey(now, timezone)
  };
}

module.exports = { dateKey, emotionIndexValue, getActivityStats, localDayStart, recalculateEmotionIndex, timezoneValue };
