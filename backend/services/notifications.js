const Notification = require("../../models/Notification");

const preferenceForKind = {
  activity: "feelings",
  acknowledgement: "reactions",
  reaction: "reactions",
  message: "messages",
  invite: "friendRequests"
};

function blockedEitherWay(user, actor) {
  if (!actor) return false;
  const userId = String(user?._id || user);
  const actorId = String(actor?._id || actor);
  return (user?.blockedUsers || []).some((id) => String(id) === actorId) || (actor?.blockedUsers || []).some((id) => String(id) === userId);
}

function clockMinutes(value) {
  const [hours, minutes] = String(value || "00:00").split(":").map(Number);
  return hours * 60 + minutes;
}

function isDndActive(user, now = new Date()) {
  const dnd = user?.dnd;
  if (!dnd?.enabled || dnd.timezone === "browser") return false;
  let parts;
  try {
    parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: dnd.timezone, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now).filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
  } catch { return false; }
  const dayMap = { Mon: "mon", Tue: "tue", Wed: "wed", Thu: "thu", Fri: "fri", Sat: "sat", Sun: "sun" };
  const days = Array.isArray(dnd.days) ? dnd.days : [];
  const day = dayMap[parts.weekday];
  const dayIndex = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].indexOf(day);
  const previousDay = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"][(dayIndex + 6) % 7];
  const currentMinutes = Number(parts.hour) * 60 + Number(parts.minute);
  const start = clockMinutes(dnd.start);
  const end = clockMinutes(dnd.end);
  if (start === end) return days.includes(day);
  if (start < end) return days.includes(day) && currentMinutes >= start && currentMinutes < end;
  return (days.includes(day) && currentMinutes >= start) || (days.includes(previousDay) && currentMinutes < end);
}

function isQuiet(user, now = new Date()) {
  const preferences = user?.notificationPreferences || {};
  if (preferences.muteLabel === "forever") return true;
  if (preferences.muteUntil && new Date(preferences.muteUntil) > now) return true;
  return isDndActive(user, now);
}

async function createNotification({ app, user, actor = null, kind, entityId = null, title, body = "", dedupeKey = null, metadata = {} }) {
  const preference = preferenceForKind[kind];
  if (blockedEitherWay(user, actor) || (preference && user.notificationPreferences?.[preference] === false) || user.notificationPreferences?.inApp === false) return null;
  const notification = await Notification.findOneAndUpdate(
    dedupeKey ? { user: user._id, dedupeKey } : { user: user._id, kind, entityId, title, deletedAt: null },
    { $setOnInsert: { user: user._id, actor, kind, entityId, dedupeKey, title, body, metadata, deliveredAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).populate("actor", "name avatarUrl");
  const io = app?.get("io");
  if (io && !isQuiet(user)) io.to("user:" + user._id).emit("notification:new", { notification: notificationPayload(notification) });
  return notification;
}

function notificationPayload(item) {
  if (!item) return null;
  return {
    id: item._id,
    actor: item.actor ? { id: item.actor._id, name: item.actor.name, avatarUrl: item.actor.avatarUrl } : null,
    kind: item.kind,
    entityId: item.entityId,
    title: item.title,
    body: item.body,
    readAt: item.readAt,
    createdAt: item.createdAt,
    metadata: item.metadata
  };
}

module.exports = { createNotification, notificationPayload, preferenceForKind, isDndActive, isQuiet };
