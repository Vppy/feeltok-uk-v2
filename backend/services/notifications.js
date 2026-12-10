const mongoose = require("mongoose");
const Notification = require("../../models/Notification");
const Friendship = require("../../models/Friendship");

let notificationIndexesReady;

function eventKey(notification) {
  return String(notification.user) + "\u0000" + notification.dedupeKey;
}

function latestDate(first, second) {
  if (!first) return second || null;
  if (!second) return first;
  return new Date(first) >= new Date(second) ? first : second;
}

function earliestDate(first, second) {
  if (!first) return second || null;
  if (!second) return first;
  return new Date(first) <= new Date(second) ? first : second;
}

async function mergeDuplicateNotifications() {
  const cursor = Notification.collection
    .find({ dedupeKey: { $type: "string" } })
    .sort({ user: 1, dedupeKey: 1, createdAt: 1, _id: 1 })
    .batchSize(250);
  let currentKey = null;
  let keeper = null;
  let duplicatesRemoved = 0;

  try {
    for await (const duplicate of cursor) {
      const key = eventKey(duplicate);
      if (key !== currentKey) {
        currentKey = key;
        keeper = duplicate;
        continue;
      }

      const duplicateIsNewer = new Date(duplicate.createdAt || 0) >= new Date(keeper.createdAt || 0);
      const useDuplicateContent = (!duplicate.deletedAt && keeper.deletedAt) ||
        (Boolean(duplicate.deletedAt) === Boolean(keeper.deletedAt) && duplicateIsNewer);
      const content = useDuplicateContent ? duplicate : keeper;
      const readAt = keeper.readAt == null || duplicate.readAt == null
        ? null
        : earliestDate(keeper.readAt, duplicate.readAt);
      const deletedAt = keeper.deletedAt == null || duplicate.deletedAt == null
        ? null
        : latestDate(keeper.deletedAt, duplicate.deletedAt);
      const merged = {
        actor: content.actor || null,
        kind: content.kind,
        entityId: content.entityId || null,
        title: content.title,
        body: content.body || "",
        metadata: content.metadata || {},
        deliveredAt: latestDate(keeper.deliveredAt, duplicate.deliveredAt),
        readAt,
        deletedAt,
        undoExpiresAt: content.undoExpiresAt || null,
        updatedAt: latestDate(keeper.updatedAt, duplicate.updatedAt)
      };

      await Notification.collection.updateOne(
        { _id: keeper._id },
        { $set: merged }
      );
      await Notification.collection.deleteOne({ _id: duplicate._id });
      keeper = { ...keeper, ...merged };
      duplicatesRemoved += 1;
    }
  } finally {
    await cursor.close();
  }

  return { duplicatesRemoved };
}

async function ensureDedupeIndex() {
  const indexes = await Notification.collection.indexes();
  const existing = indexes.find((index) =>
    JSON.stringify(index.key) === JSON.stringify({ user: 1, dedupeKey: 1 })
  );
  const expectedPartialFilter = { dedupeKey: { $type: "string" } };
  const validExistingIndex = existing?.unique && (
    !existing.partialFilterExpression ||
    existing.sparse ||
    JSON.stringify(existing.partialFilterExpression) === JSON.stringify(expectedPartialFilter)
  );

  if (validExistingIndex) return;
  if (existing && !validExistingIndex) {
    try {
      await Notification.collection.dropIndex(existing.name);
    } catch (error) {
      if (error.code !== 27) throw error;
    }
  }

  await Notification.collection.createIndex(
    { user: 1, dedupeKey: 1 },
    {
      unique: true,
      partialFilterExpression: expectedPartialFilter
    }
  );
}

async function initializeNotificationIndexes() {
  const schemaIndexes = Notification.schema.indexes();
  for (const [fields, options] of schemaIndexes) {
    if (fields.user === 1 && fields.dedupeKey === 1) continue;
    await Notification.collection.createIndex(fields, options);
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const merged = await mergeDuplicateNotifications();
    if (merged.duplicatesRemoved) {
      console.warn(
        `[Notification migration] Consolidated ${merged.duplicatesRemoved} duplicate event notification(s).`
      );
    }

    try {
      await ensureDedupeIndex();
      return;
    } catch (error) {
      if (error.code !== 11000 || attempt === 2) {
        throw new Error(
          "Notification deduplication index could not be initialized. Resolve duplicate event notifications and verify database index permissions."
        );
      }
    }
  }
}

async function ensureNotificationIndexes() {
  if (mongoose.connection.readyState !== 1) return;
  if (!notificationIndexesReady) {
    notificationIndexesReady = initializeNotificationIndexes().catch((error) => {
      notificationIndexesReady = null;
      throw error;
    });
  }
  await notificationIndexesReady;
}

const preferenceForKind = {
  activity: "feelings",
  acknowledgement: "feelings",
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
  if (!dnd?.enabled) return false;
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
  if (typeof dedupeKey !== "string" || !dedupeKey.trim()) throw new Error("A deduplication key is required for notifications.");
  await ensureNotificationIndexes();
  const query = { user: user._id, dedupeKey };
  const now = new Date();
  const update = {
    $set: {
      actor: actor?._id || actor || null,
      kind,
      entityId,
      title,
      body,
      metadata,
      deliveredAt: now
    },
    $setOnInsert: { readAt: null, deletedAt: null, undoExpiresAt: null }
  };
  let notification;
  let created = false;
  try {
    const result = await Notification.findOneAndUpdate(query, update, {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      includeResultMetadata: true
    });
    notification = result.value;
    created = !result.lastErrorObject?.updatedExisting;
  } catch (error) {
    if (error.code !== 11000) throw error;
    notification = await Notification.findOneAndUpdate(query, update, { new: true });
    if (!notification) throw error;
  }
  await notification.populate("actor", "name avatarUrl");
  const io = app?.get("io");
  if (created && io && !isQuiet(user)) io.to("user:" + user._id).emit("notification:new", { notification: await notificationPayloadFor(notification, user._id) });
  return notification;
}

async function createNotificationsBatch({
  app,
  users = [],
  actor = null,
  kind,
  entityId = null,
  title,
  body = "",
  dedupeKey,
  metadata = {}
}) {
  if (typeof dedupeKey !== "string" || !dedupeKey.trim()) {
    throw new Error("A deduplication key is required for batch notifications.");
  }
  await ensureNotificationIndexes();

  const eligibleUsers = users.filter((user) => {
    const preference = preferenceForKind[kind];

    return !blockedEitherWay(user, actor) &&
      !(preference && user.notificationPreferences?.[preference] === false) &&
      user.notificationPreferences?.inApp !== false;
  });

  if (!eligibleUsers.length) return [];

  const userIds = eligibleUsers.map((user) => user._id);

  const now = new Date();
  const results = await Promise.all(eligibleUsers.map(async (recipient) => {
    const query = { user: recipient._id, dedupeKey };
    const update = {
      $set: {
        actor: actor?._id || actor || null,
        kind,
        entityId,
        title,
        body,
        metadata,
        deliveredAt: now
      },
      $setOnInsert: { readAt: null, deletedAt: null, undoExpiresAt: null }
    };
    let result;
    try {
      result = await Notification.findOneAndUpdate(query, update, {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
        includeResultMetadata: true
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      const notification = await Notification.findOneAndUpdate(query, update, { new: true });
      if (!notification) throw error;
      result = { value: notification, lastErrorObject: { updatedExisting: true } };
    }
    return {
      notification: result.value,
      recipient,
      created: !result.lastErrorObject?.updatedExisting
    };
  }));
  const inserted = results.filter((result) => result.created);
  if (inserted.length) {
    await Notification.populate(inserted.map((result) => result.notification), {
      path: "actor",
      select: "name avatarUrl"
    });

    const io = app?.get("io");
    if (io) {
      await Promise.all(inserted.map(async ({ notification, recipient }) => {
        if (!isQuiet(recipient)) {
          io.to("user:" + recipient._id).emit("notification:new", {
            notification: await notificationPayloadFor(notification, recipient._id)
          });
        }
      }));
    }
  }

  return Notification.find({
    user: { $in: userIds },
    dedupeKey
  }).populate("actor", "name avatarUrl");
}


function friendRequestState(item, viewerId, friendship) {
  const unavailable = { status: "unavailable", canRespond: false };
  if (!item || item.kind !== "invite" || !item.entityId || !viewerId || String(item.user) !== String(viewerId)) return unavailable;
  if (!friendship || (String(friendship.userA) !== String(viewerId) && String(friendship.userB) !== String(viewerId))) return { status: "removed", canRespond: false };
  const notificationVersion = Number(item.metadata?.requestVersion);
  const friendshipVersion = Number(friendship.requestVersion || 1);
  if (Number.isInteger(notificationVersion) && notificationVersion !== friendshipVersion) return { status: "superseded", canRespond: false };
  if (!Number.isInteger(notificationVersion) && friendship.status === "pending" && friendship.updatedAt && item.createdAt && new Date(friendship.updatedAt) > new Date(item.createdAt)) return { status: "superseded", canRespond: false };
  if (friendship.status === "pending") {
    const incoming = String(friendship.requestedBy) !== String(viewerId);
    return { status: incoming ? "pending-incoming" : "pending-outgoing", canRespond: incoming };
  }
  if (["accepted", "declined", "removed"].includes(friendship.status)) return { status: friendship.status, canRespond: false };
  return unavailable;
}

function notificationPayload(item, viewerId = null, friendship = null) {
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
    metadata: item.metadata,
    friendRequest: friendRequestState(item, viewerId, friendship)
  };
}

async function notificationPayloadFor(item, viewerId) {
  if (!item || item.kind !== "invite" || !item.entityId) return notificationPayload(item, viewerId, null);
  const friendship = await Friendship.findById(item.entityId).select("userA userB requestedBy status requestVersion updatedAt").lean();
  return notificationPayload(item, viewerId, friendship);
}

async function notificationPayloads(items, viewerId) {
  const rows = Array.isArray(items) ? items : [];
  const entityIds = rows.filter((item) => item.kind === "invite" && item.entityId).map((item) => item.entityId);
  const friendships = entityIds.length ? await Friendship.find({ _id: { $in: entityIds } }).select("userA userB requestedBy status requestVersion updatedAt").lean() : [];
  const byId = new Map(friendships.map((friendship) => [String(friendship._id), friendship]));
  return rows.map((item) => notificationPayload(item, viewerId, byId.get(String(item.entityId))));
}

module.exports = {
  createNotification,
  createNotificationsBatch,
  notificationPayload,
  notificationPayloadFor,
  notificationPayloads,
  friendRequestState,
  preferenceForKind,
  isDndActive,
  isQuiet,
  ensureNotificationIndexes,
  initializeNotificationIndexes
};
