const express = require("express");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const User = require("../../models/User");
const Session = require("../../models/Session");
const SecurityEvent = require("../../models/SecurityEvent");
const Friendship = require("../../models/Friendship");
const { requireDatabase } = require("../config/db");
const { authenticate, publicUser, clearSessionCookie } = require("../middleware/auth");
const { objectId, optionalString, requireString, passwordValue, validationError, enumValue, plainObject, booleanValue, email } = require("../middleware/validation");
const { createUserExportStream } = require("../services/export");
const { comparePassword, hashPassword, hashOpaqueToken, revokeAllSessions, revokeOtherSessions, revokeSession } = require("../services/auth");
const { appUrl, emailConfigured, sendEmail } = require("../services/email");
const { disconnectUser } = require("../services/socket-sessions");
const { recordSecurityEvent } = require("../services/security");
const { areFriends, friendshipBetween, isBlocked, pair } = require("../services/privacy");
const { emitFriendshipUpdated, getMutualFriends, getMutualFriendsByTarget } = require("../services/friendships");
const { broadcastPresence, sendPresenceSnapshot, broadcastReadReceiptPreference } = require("../services/chat-privacy");
const { imageIdFromUrl, imageUrl, assertOwnedImage, cleanupReplacedImage, withUserImageLock } = require("../services/image-storage");
const { deleteUserAccount } = require("../services/account-deletion");
const { isValidIanaTimezone } = require("../../lib/timezone");

const router = express.Router();
const searchRateLimit = rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: "draft-8", legacyHeaders: false, identifier: "user-search", keyGenerator: (req) => String(req.auth.user._id) });
const sensitiveRateLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false, identifier: "sensitive-account", keyGenerator: (req) => String(req.auth.user._id) });
const EMOTION_NAMES = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];
const EMOTION_KEYS = { love: "Love", gratitude: "Gratitude", apology: "Apology", appreciation: "Appreciation", mindfulness: "Mindfulness", thanks: "Thank You" };
const PRIVACY_ENUMS = {
  profileVisibility: ["everyone", "friends", "private"],
  whoCanSendFeelings: ["everyone", "friends", "no-one"],
  whoCanSendMessages: ["everyone", "friends", "no-one"],
  whoCanSendFriendRequests: ["everyone", "friends-of-friends", "no-one"]
};
const PRIVACY_BOOLS = ["onlineStatus", "lastSeen", "readReceipts"];
const PREFERENCE_BOOLS = ["inApp", "email", "dailyNudge", "feelings", "messages", "friendRequests", "reactions"];
const DND_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function nestedSet(prefix, values) {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [prefix + "." + key, value]));
}

function privacyValues(input) {
  const body = plainObject(input, "Privacy settings");
  const values = {};
  for (const [key, allowed] of Object.entries(PRIVACY_ENUMS)) if (body[key] !== undefined) values[key] = enumValue(body[key], key, allowed);
  for (const key of PRIVACY_BOOLS) if (body[key] !== undefined) values[key] = booleanValue(body[key], key);
  return values;
}

function preferenceValues(input) {
  const body = plainObject(input, "Notification preferences");
  const values = {};
  for (const key of PREFERENCE_BOOLS) if (body[key] !== undefined) values[key] = booleanValue(body[key], key);
  return values;
}

function timeValue(value, field) {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw validationError(field + " must use 24-hour HH:MM format.");
  return value;
}

function timezoneValue(value) {
  if (!isValidIanaTimezone(value)) throw validationError("Time zone is invalid.");
  return value;
}

function dndValues(input) {
  const body = plainObject(input, "Do Not Disturb settings");
  const values = {};
  if (body.enabled !== undefined) values.enabled = booleanValue(body.enabled, "enabled");
  if (body.start !== undefined) values.start = timeValue(body.start, "Start time");
  if (body.end !== undefined) values.end = timeValue(body.end, "End time");
  if (body.days !== undefined) {
    if (!Array.isArray(body.days) || body.days.length > DND_DAYS.length || body.days.some((day) => !DND_DAYS.includes(day)) || new Set(body.days).size !== body.days.length) throw validationError("Days are invalid.");
    values.days = body.days;
  }
  if (body.timezone !== undefined) values.timezone = timezoneValue(body.timezone);
  return values;
}

function assetValue(value, field) {
  const result = optionalString(value, field, { max: 2048 });
  if (result === undefined) return null;
  const id = imageIdFromUrl(result);
  if (!id) throw validationError(field + " must be a stored profile image.");
  return imageUrl(id);
}

function avatarPositionValue(input) {
  const body = plainObject(input, "Avatar position");
  const objectPosition = body.objectPosition === undefined ? "50% 50%" : requireString(body.objectPosition, "Avatar position", { max: 30 });
  if (!/^[0-9]{1,3}% [0-9]{1,3}%$/.test(objectPosition)) throw validationError("Avatar position is invalid.");
  const zoom = body.zoom === undefined ? 1 : Number(body.zoom);
  if (!Number.isFinite(zoom) || zoom < 1 || zoom > 2) throw validationError("Avatar zoom is invalid.");
  return { objectPosition, zoom };
}

function emotionValue(value) {
  if (value === null || value === "") return null;
  if (EMOTION_NAMES.includes(value)) return value;
  if (EMOTION_KEYS[value]) return EMOTION_KEYS[value];
  throw validationError("Favourite emotion is invalid.");
}

function statusValue(value) {
  if (value === null || value === "") return null;
  const body = plainObject(value, "Status");
  const text = requireString(body.text, "Status", { max: 80 });
  const expiryPreference = body.expiryPreference || body.expiry || "today";
  enumValue(expiryPreference, "Status expiry", ["today", "24h", "forever"]);
  const expiresAt = expiryPreference === "today" ? (() => { const date = new Date(); date.setHours(24, 0, 0, 0); return date; })() : expiryPreference === "24h" ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null;
  return { text, expiryPreference, expiresAt };
}

function activeStatus(status) {
  if (!status?.expiresAt) return status || null;
  const expiresAt = new Date(status.expiresAt);
  return !Number.isNaN(expiresAt.getTime()) && expiresAt <= new Date() ? null : status;
}

function ownProfile(user) {
  const value = publicUser(user);
  value.status = activeStatus(value.status);
  if (value.favoriteEmotion) value.favoriteEmotion = Object.entries(EMOTION_KEYS).find(([, name]) => name === value.favoriteEmotion)?.[0] || value.favoriteEmotion;
  return value;
}

function safeProfile(user) {
  return { id: user._id, name: user.name, story: user.story, avatarUrl: user.avatarUrl, coverUrl: user.coverUrl, favoriteEmotion: user.favoriteEmotion, status: activeStatus(user.status), createdAt: user.createdAt };
}

function profilePatch(body) {
  body = plainObject(body, "Profile update");
  const update = {};
  if (body.name !== undefined) update.name = requireString(body.name, "Name", { min: 2, max: 80 });
  if (body.story !== undefined || body.bio !== undefined) update.story = optionalString(body.story ?? body.bio, "Bio", { max: 180 }) || "";
  if (body.avatarUrl !== undefined) update.avatarUrl = assetValue(body.avatarUrl, "Avatar URL");
  if (body.avatarPosition !== undefined) update.avatarPosition = avatarPositionValue(body.avatarPosition);
  if (body.coverUrl !== undefined) update.coverUrl = assetValue(body.coverUrl, "Cover URL");
  if (body.favoriteEmotion !== undefined) update.favoriteEmotion = emotionValue(body.favoriteEmotion);
  if (body.status !== undefined) update.status = statusValue(body.status);
  if (body.privacy !== undefined) Object.assign(update, nestedSet("privacy", privacyValues(body.privacy)));
  if (body.notificationPreferences !== undefined) Object.assign(update, nestedSet("notificationPreferences", preferenceValues(body.notificationPreferences)));
  if (body.dnd !== undefined) Object.assign(update, nestedSet("dnd", dndValues(body.dnd)));
  return update;
}

router.use(requireDatabase, authenticate);

router.get("/me", (req, res) => res.json({ data: { user: ownProfile(req.auth.user) } }));

router.patch("/me", async (req, res) => {
  const update = profilePatch(req.body || {});
  if (!Object.keys(update).length) throw validationError("At least one profile field is required.");
  const save = async () => {
    const current = await User.findById(req.auth.user._id);
    if (!current) return res.status(404).json({ error: { code: "ACCOUNT_UNAVAILABLE", message: "This account is unavailable." } });
    const oldImages = {};
    for (const purpose of ["avatar", "cover"]) {
      const urlField = purpose + "Url";
      const idField = purpose + "ImageId";
      if (!Object.prototype.hasOwnProperty.call(update, urlField)) continue;
      oldImages[purpose] = current[idField] || imageIdFromUrl(current[urlField]);
      const nextId = update[urlField] ? imageIdFromUrl(update[urlField]) : null;
      if (nextId) await assertOwnedImage({ id: nextId, userId: req.auth.user._id, purpose });
      update[idField] = nextId;
      update[urlField] = nextId ? imageUrl(nextId) : null;
    }
    const user = await User.findOneAndUpdate({ _id: req.auth.user._id, deletedAt: null, deactivatedAt: null }, { $set: update }, { returnDocument: "after", runValidators: true });
    if (!user) return res.status(404).json({ error: { code: "ACCOUNT_UNAVAILABLE", message: "This account is unavailable." } });
    for (const purpose of Object.keys(oldImages)) {
      const idField = purpose + "ImageId";
      await cleanupReplacedImage({ oldId: oldImages[purpose], newId: user[idField], userId: user._id, purpose });
    }
    res.json({ data: { user: ownProfile(user) } });
  };
  return (update.avatarUrl !== undefined || update.coverUrl !== undefined) ? withUserImageLock(req.auth.user._id, save) : save();
});

router.patch("/me/privacy", async (req, res) => {
  const privacy = privacyValues(req.body || {});
  if (!Object.keys(privacy).length) throw validationError("At least one privacy setting is required.");
  const user = await User.findByIdAndUpdate(req.auth.user._id, { $set: nestedSet("privacy", privacy) }, { returnDocument: "after", runValidators: true });
  const io = req.app.get("io");
  io?.to("user:" + user._id).emit("privacy:updated", { userId: user._id, privacy: user.privacy });
  if (privacy.onlineStatus !== undefined || privacy.lastSeen !== undefined) {
    await broadcastPresence(io, user._id);
    await sendPresenceSnapshot(io, user._id);
  }
  if (privacy.readReceipts !== undefined) await broadcastReadReceiptPreference(io, user._id, privacy.readReceipts);
  res.json({ data: { privacy: user.privacy } });
});

router.patch("/me/notification-preferences", async (req, res) => {
  const values = preferenceValues(req.body || {});
  if (!Object.keys(values).length) throw validationError("At least one notification preference is required.");
  const user = await User.findByIdAndUpdate(req.auth.user._id, { $set: nestedSet("notificationPreferences", values) }, { returnDocument: "after", runValidators: true });
  res.json({ data: { notificationPreferences: user.notificationPreferences } });
});

router.patch("/me/dnd", async (req, res) => {
  const values = dndValues(req.body || {});
  if (!Object.keys(values).length) throw validationError("At least one Do Not Disturb setting is required.");
  const user = await User.findByIdAndUpdate(req.auth.user._id, { $set: nestedSet("dnd", values) }, { returnDocument: "after", runValidators: true });
  res.json({ data: { dnd: user.dnd } });
});

router.patch("/me/email", sensitiveRateLimit, async (req, res) => {
  const currentPassword = passwordValue(req.body.currentPassword, "Current password");
  const newEmail = email(req.body.email);
  const user = await User.findById(req.auth.user._id).select("+passwordHash");
  if (!(await comparePassword(currentPassword, user.passwordHash))) return res.status(401).json({ error: { code: "PASSWORD_INVALID", message: "The current password is incorrect." } });
  if (newEmail === user.email) return res.status(400).json({ error: { code: "EMAIL_UNCHANGED", message: "Your new email address must be different from your current address." } });
  if (await User.exists({ email: newEmail, _id: { $ne: user._id } })) return res.status(409).json({ error: { code: "EMAIL_IN_USE", message: "An account already uses that email address." } });
  if (!emailConfigured()) return res.status(503).json({ error: { code: "EMAIL_SERVICE_UNAVAILABLE", message: "Email verification delivery is not configured." } });
  const token = crypto.randomBytes(32).toString("hex");
  user.pendingEmail = newEmail;
  user.emailVerificationTokenHash = hashOpaqueToken(token);
  user.emailVerificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();
  const link = appUrl("/auth?verify=" + encodeURIComponent(token));
  try {
    await sendEmail({
      to: newEmail,
      subject: "Confirm your new FeelTok email address",
      text: "Confirm this address within 24 hours: " + link,
      html: '<p>Confirm this address within 24 hours.</p><p><a href="' + link + '">Confirm email address</a></p>'
    });
  } catch (error) {
    console.warn(JSON.stringify({ level: "warn", event: "users.email_change_email_failed", code: error.code || error.name || "ERROR" }));
    return res.status(502).json({ error: { code: "EMAIL_DELIVERY_FAILED", message: "We could not send the verification email. Please try again later." } });
  }
  res.status(202).json({ data: { ok: true, pendingEmail: newEmail, message: "Check your new inbox to confirm the change." } });
});

router.post("/me/password", sensitiveRateLimit, async (req, res) => {
  const currentPassword = passwordValue(req.body.currentPassword, "Current password");
  const newPassword = passwordValue(req.body.newPassword, "New password");
  const user = await User.findById(req.auth.user._id).select("+passwordHash");
  if (!(await comparePassword(currentPassword, user.passwordHash))) return res.status(401).json({ error: { code: "PASSWORD_INVALID", message: "The current password is incorrect." } });
  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  await revokeOtherSessions(user._id, req.auth.session._id, "password_changed", req.app.get("io"));
  await recordSecurityEvent({ user, type: "password_changed", session: req.auth.session, req });
  res.json({ data: { ok: true } });
});

router.get("/me/data-export", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.set("Content-Disposition", "attachment; filename=feeltok-data-export.json");
  res.type("application/json");
  const stream = createUserExportStream(req.auth.user);
  stream.once("error", (error) => {
    if (req.aborted || res.destroyed) return;
    console.error(`[Data export] Stream failed (${error.name || "Error"}).`);
    stream.unpipe(res);
    if (!res.headersSent) {
      res.removeHeader("Content-Disposition");
      next(error);
    } else {
      res.destroy();
    }
  });
  res.once("close", () => {
    if (!res.writableFinished) stream.destroy();
  });
  stream.pipe(res);
});

router.get("/me/sessions", async (req, res) => {
  const sessions = await Session.find({ user: req.auth.user._id, revokedAt: null, expiresAt: { $gt: new Date() } }).sort({ lastActiveAt: -1 }).lean();
  res.set("Cache-Control", "no-store");
  res.json({ data: sessions.map((session) => ({ id: session._id, browser: session.browser, operatingSystem: session.operatingSystem, current: String(session._id) === String(req.auth.session._id), lastActiveAt: session.lastActiveAt, expiresAt: session.expiresAt, createdAt: session.createdAt })) });
});

router.delete("/me/sessions/:id", async (req, res) => {
  const session = await Session.findOne({ _id: objectId(req.params.id, "Session id"), user: req.auth.user._id, revokedAt: null });
  if (!session) return res.status(404).json({ error: { code: "SESSION_NOT_FOUND", message: "Session not found." } });
  await revokeSession(session, "revoked_by_user", req.app.get("io"));
  await recordSecurityEvent({ user: req.auth.user, type: "session_revoked", session, req, metadata: { reason: "revoked_by_user" } });
  res.json({ data: { ok: true } });
});

router.post("/me/sessions/logout-all", async (req, res) => {
  await revokeAllSessions(req.auth.user._id, "logout_all", req.app.get("io"));
  await recordSecurityEvent({ user: req.auth.user, type: "logout_all", req });
  clearSessionCookie(res);
  res.json({ data: { ok: true } });
});

router.get("/me/security-events", async (req, res) => {
  const events = await SecurityEvent.find({ user: req.auth.user._id }).sort({ createdAt: -1 }).limit(100).lean();
  res.set("Cache-Control", "no-store");
  res.json({ data: events.map((event) => ({ id: event._id, type: event.type, ipAddress: event.ipAddress, userAgent: event.userAgent, createdAt: event.createdAt })) });
});

router.get("/me/blocked", async (req, res) => {
  const user = await User.findById(req.auth.user._id).populate("blockedUsers", "name avatarUrl");
  res.json({ data: { users: (user.blockedUsers || []).map(safeProfile) } });
});

router.post("/me/blocked/:id", async (req, res) => {
  const id = objectId(req.params.id, "User id");
  if (String(id) === String(req.auth.user._id)) throw validationError("You cannot block yourself.");
  const target = await User.findOne({ _id: id, deletedAt: null });
  if (!target) return res.status(404).json({ error: { code: "USER_NOT_FOUND", message: "User not found." } });
  await User.findByIdAndUpdate(req.auth.user._id, { $addToSet: { blockedUsers: id } });
  // Blocking ends an accepted friendship; the friend list hides blocked users.
  const friendship = await Friendship.findOneAndUpdate(
    { status: "accepted", $or: [{ userA: req.auth.user._id, userB: id }, { userA: id, userB: req.auth.user._id }] },
    { $set: { status: "removed", respondedAt: new Date() }, $inc: { requestVersion: 1 } },
    { returnDocument: "after", runValidators: true }
  );
  if (friendship) emitFriendshipUpdated(req.app, friendship, "friendship-removed");
  res.json({ data: { user: safeProfile(target) } });
});

router.delete("/me/blocked/:id", async (req, res) => {
  const id = objectId(req.params.id, "User id");
  await User.findByIdAndUpdate(req.auth.user._id, { $pull: { blockedUsers: id } });
  res.json({ data: { ok: true } });
});

router.post("/me/deactivate", sensitiveRateLimit, async (req, res) => {
  const password = passwordValue(req.body.password);
  const user = await User.findById(req.auth.user._id).select("+passwordHash");
  if (!(await comparePassword(password, user.passwordHash))) return res.status(401).json({ error: { code: "PASSWORD_INVALID", message: "The password is incorrect." } });
  user.deactivatedAt = new Date();
  await user.save();
  await revokeAllSessions(user._id, "account_deactivated", req.app.get("io"));
  await recordSecurityEvent({ user, type: "account_deactivated", req });
  clearSessionCookie(res);
  res.json({ data: { ok: true } });
});

router.delete("/me", sensitiveRateLimit, async (req, res) => {
  const password = passwordValue(req.body.password);
  const user = await User.findById(req.auth.user._id).select("+passwordHash");
  if (!user) return res.status(404).json({ error: { code: "ACCOUNT_UNAVAILABLE", message: "This account is unavailable." } });
  if (!(await comparePassword(password, user.passwordHash))) return res.status(401).json({ error: { code: "PASSWORD_INVALID", message: "The password is incorrect." } });
  return withUserImageLock(user._id, async () => {
    try {
      await deleteUserAccount(user._id);
    } catch (error) {
      if (error.code === "ACCOUNT_DELETION_TRANSACTION_UNSUPPORTED") {
        return res.status(503).json({ error: { code: error.code, message: error.message } });
      }
      throw error;
    }

    disconnectUser(req.app.get("io"), user._id);
    clearSessionCookie(res);
    res.status(202).json({
      data: {
        ok: true,
        message: "Account deletion completed. Stored-file cleanup has been queued.",
        cleanupStatus: "queued"
      }
    });
  });
});

router.get("/me/friends", async (req, res) => {
  const search = String(req.query.search || "").trim();
  const friendships = await Friendship.find({ $or: [{ userA: req.auth.user._id }, { userB: req.auth.user._id }], status: "accepted" }).populate("userA userB", "name story avatarUrl coverUrl favoriteEmotion status").lean();
  const users = friendships.map((friendship) => String(friendship.userA._id) === String(req.auth.user._id) ? friendship.userB : friendship.userA).filter(Boolean).filter((user) => !isBlocked(req.auth.user, user._id)).filter((user) => !search || user.name.toLowerCase().includes(search.toLowerCase()));
  res.json({ data: { friends: users.map(safeProfile) } });
});

router.delete("/me/friends/:id", async (req, res) => {
  const id = objectId(req.params.id, "User id");
  const friendship = await Friendship.findOneAndUpdate(
    { status: "accepted", $or: [{ userA: req.auth.user._id, userB: id }, { userA: id, userB: req.auth.user._id }] },
    { $set: { status: "removed", respondedAt: new Date() }, $inc: { requestVersion: 1 } },
    { returnDocument: "after", runValidators: true }
  );
  if (!friendship) return res.status(404).json({ error: { code: "FRIENDSHIP_NOT_FOUND", message: "You are not currently friends with this person." } });
  emitFriendshipUpdated(req.app, friendship, "friendship-removed");
  const target = await User.findOne({ _id: id, deletedAt: null }).select("privacy blockedUsers").lean();
  const mutualFriends = target && target.privacy?.whoCanSendFriendRequests === "friends-of-friends"
    ? await getMutualFriends(req.auth.user, target)
    : [];
  const requestAllowed = Boolean(target && !isBlocked(req.auth.user, id) && !isBlocked(target, req.auth.user._id) && target.privacy?.whoCanSendFriendRequests !== "no-one" && (target.privacy?.whoCanSendFriendRequests !== "friends-of-friends" || mutualFriends.length > 0));
  res.json({ data: { ok: true, status: friendship.status, friendshipId: friendship._id, requestVersion: friendship.requestVersion || 1, requestAllowed } });
});

router.post("/me/friend-requests", async (req, res) => {
  const id = objectId(req.body.userId, "User id");
  if (String(id) === String(req.auth.user._id)) throw validationError("You cannot send a request to yourself.");
  const target = await User.findOne({ _id: id, deletedAt: null });
  if (!target || isBlocked(req.auth.user, id) || isBlocked(target, req.auth.user._id)) return res.status(404).json({ error: { code: "USER_NOT_FOUND", message: "User not found." } });
  const existing = await friendshipBetween(req.auth.user._id, id);
  if (existing?.status === "accepted") return res.status(409).json({ error: { code: "ALREADY_FRIENDS", message: "You are already friends with this person." } });
  if (existing?.status === "pending") return res.status(409).json({ error: { code: String(existing.requestedBy) === String(req.auth.user._id) ? "FRIEND_REQUEST_PENDING" : "FRIEND_REQUEST_RECEIVED", message: String(existing.requestedBy) === String(req.auth.user._id) ? "Friend request already sent." : "This person has already sent you a friend request." } });
  if (target.privacy?.whoCanSendFriendRequests === "no-one" || (target.privacy?.whoCanSendFriendRequests === "friends-of-friends" && !(await getMutualFriends(req.auth.user, target)).length)) return res.status(403).json({ error: { code: "FRIEND_REQUEST_NOT_ALLOWED", message: "This person is not accepting friend requests from you." } });
  let friendship;
  if (existing) {
    friendship = await Friendship.findOneAndUpdate({ _id: existing._id, userA: existing.userA, userB: existing.userB, status: { $in: ["declined", "removed"] } }, { $set: { requestedBy: req.auth.user._id, status: "pending", respondedAt: null }, $inc: { requestVersion: 1 } }, { returnDocument: "after", runValidators: true });
  } else {
    try {
      const friendshipPair = pair(req.auth.user._id, id);
      friendship = await Friendship.findOneAndUpdate(friendshipPair, { $setOnInsert: { ...friendshipPair, requestedBy: req.auth.user._id, status: "pending", respondedAt: null, requestVersion: 1 } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true });
    } catch (error) {
      if (error.code !== 11000) throw error;
      friendship = await friendshipBetween(req.auth.user._id, id);
    }
  }
  if (!friendship || friendship.status !== "pending" || String(friendship.requestedBy) !== String(req.auth.user._id)) return res.status(409).json({ error: { code: "FRIEND_REQUEST_CHANGED", message: "This friendship changed while the request was being sent." } });
  const requestVersion = friendship.requestVersion || 1;
  const { createNotification } = require("../services/notifications");
  await createNotification({ app: req.app, user: target, actor: req.auth.user, kind: "invite", entityId: friendship._id, title: "New friend request", body: req.auth.user.name + " would like to connect.", dedupeKey: `friend-request:${friendship._id}:${requestVersion}`, metadata: { requestType: "incoming", requestVersion } });
  emitFriendshipUpdated(req.app, friendship, "friend-request-sent");
  res.status(201).json({ data: { id: friendship._id, status: friendship.status } });
});

router.get("/search", searchRateLimit, async (req, res) => {
  const search = String(req.query.query || "").trim();
  if (search.length < 3) return res.json({ data: { users: [] } });
  if (search.length > 80) throw validationError("Search is too long.");
  const expression = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const candidates = await User.find({ _id: { $ne: req.auth.user._id, $nin: req.auth.user.blockedUsers || [] }, name: expression, blockedUsers: { $ne: req.auth.user._id }, deletedAt: null, deactivatedAt: null, $or: [{ "privacy.profileVisibility": "everyone" }, { "privacy.profileVisibility": "friends", "privacy.whoCanSendFriendRequests": { $in: ["everyone", "friends-of-friends"] } }] }).select("name story avatarUrl coverUrl favoriteEmotion status privacy blockedUsers createdAt").limit(40).lean();
  const candidateIds = candidates.map((user) => user._id);
  const [relationships, mutualFriendsByTarget] = await Promise.all([
    candidateIds.length
      ? Friendship.find({ $or: [{ userA: req.auth.user._id, userB: { $in: candidateIds } }, { userB: req.auth.user._id, userA: { $in: candidateIds } }] }).lean()
      : [],
    getMutualFriendsByTarget(req.auth.user, candidates)
  ]);
  const relationshipByUser = new Map(relationships.map((row) => [
    String(row.userA) === String(req.auth.user._id) ? String(row.userB) : String(row.userA),
    row
  ]));
  const discoverable = [];
  for (const user of candidates) {
    if (isBlocked(user, req.auth.user._id)) continue;
    const relationship = relationshipByUser.get(String(user._id));
    const visibility = user.privacy?.profileVisibility || "friends";
    const canSeeProfile = visibility === "everyone" || (visibility === "friends" && relationship?.status === "accepted");
    const mutualFriends = mutualFriendsByTarget.get(String(user._id)) || [];
    const canRequest = user.privacy?.whoCanSendFriendRequests !== "no-one" &&
      (user.privacy?.whoCanSendFriendRequests !== "friends-of-friends" || mutualFriends.length > 0) &&
      !isBlocked(req.auth.user, user._id) && !isBlocked(user, req.auth.user._id);
    const discoverableByRequestPrivacy = user.privacy?.whoCanSendFriendRequests === "everyone" ||
      (user.privacy?.whoCanSendFriendRequests === "friends-of-friends" && mutualFriends.length > 0);
    if (canSeeProfile || discoverableByRequestPrivacy) {
      discoverable.push({ user, canSeeProfile, relationship, requestAllowed: canRequest, mutualFriendsCount: mutualFriends.length });
    }
  }
  const statusFor = (friendship) => {
    if (!friendship) return "none";
    if (friendship.status === "accepted") return "friends";
    if (friendship.status === "pending") return String(friendship.requestedBy) === String(req.auth.user._id) ? "pending-sent" : "pending-received";
    return "none";
  };
  res.json({ data: { users: discoverable.slice(0, 20).map(({ user, canSeeProfile, relationship, requestAllowed, mutualFriendsCount }) => ({ ...(canSeeProfile ? safeProfile(user) : { id: user._id, name: user.name, story: "", avatarUrl: null, coverUrl: null }), connectionStatus: statusFor(relationship), requestAllowed, mutualFriendsCount })) } });
});

router.get("/:id", async (req, res) => {
  const user = await User.findOne({ _id: objectId(req.params.id, "User id"), deletedAt: null });
  if (!user) return res.status(404).json({ error: { code: "USER_NOT_FOUND", message: "User not found." } });
  const visible = String(req.auth.user._id) === String(user._id) || user.privacy?.profileVisibility === "everyone" || (user.privacy?.profileVisibility === "friends" && await areFriends(req.auth.user._id, user._id));
  if (!visible || isBlocked(req.auth.user, user._id) || isBlocked(user, req.auth.user._id)) return res.status(404).json({ error: { code: "USER_NOT_FOUND", message: "User not found." } });
  const friendship = String(req.auth.user._id) === String(user._id) ? null : await Friendship.findOne({ $or: [{ userA: req.auth.user._id, userB: user._id }, { userA: user._id, userB: req.auth.user._id }] }).select("status").lean();
  const friendshipStatus = String(req.auth.user._id) === String(user._id) ? "self" : friendship?.status === "accepted" ? "friends" : friendship?.status === "pending" ? "pending" : "not-friends";
  const mutualFriends = await getMutualFriends(req.auth.user, user);
  res.json({ data: { user: { ...safeProfile(user), friendshipStatus, mutualFriends: mutualFriends.map(safeProfile) } } });
});

module.exports = router;
