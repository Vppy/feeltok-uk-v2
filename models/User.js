const mongoose = require("mongoose");
const { DEFAULT_TIMEZONE, isValidIanaTimezone } = require("../lib/timezone");

const StatusSchema = new mongoose.Schema({
  text: { type: String, trim: true, maxlength: 80 },
  expiryPreference: { type: String, enum: ["today", "24h", "forever"], default: "today" },
  expiresAt: { type: Date, default: null }
}, { _id: false });

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, match: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, unique: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  avatarUrl: { type: String, default: null },
  avatarImageId: { type: mongoose.Schema.Types.ObjectId, default: null },
  avatarPosition: {
    objectPosition: { type: String, match: /^[0-9]{1,3}% [0-9]{1,3}%$/, default: "50% 50%" },
    zoom: { type: Number, min: 1, max: 2, default: 1 }
  },
  coverUrl: { type: String, default: null },
  coverImageId: { type: mongoose.Schema.Types.ObjectId, default: null },
  story: { type: String, maxlength: 180, default: "" },
  favoriteEmotion: { type: String, enum: ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"], default: null },
  status: { type: StatusSchema, default: null },
  roles: { type: [String], enum: ["Mother", "Friend", "Colleague", "Partner", "Daughter", "Admin", "Moderator", "Superadmin", "superadmin", "user"], default: ["Friend"] },
  inviteId: { type: mongoose.Schema.Types.ObjectId, ref: "Invite", default: null },
  emotionIndex: { type: Number, default: 0, min: 0, max: 100 },
  notificationPreferences: {
    inApp: { type: Boolean, default: true },
    email: { type: Boolean, default: false },
    dailyNudge: { type: Boolean, default: true },
    feelings: { type: Boolean, default: true },
    messages: { type: Boolean, default: true },
    friendRequests: { type: Boolean, default: true },
    reactions: { type: Boolean, default: true },
    muteUntil: { type: Date, default: null },
    muteLabel: { type: String, default: null }
  },
  privacy: {
    profileVisibility: { type: String, enum: ["everyone", "friends", "private"], default: "friends" },
    onlineStatus: { type: Boolean, default: true },
    lastSeen: { type: Boolean, default: true },
    readReceipts: { type: Boolean, default: true },
    whoCanSendFeelings: { type: String, enum: ["everyone", "friends", "no-one"], default: "everyone" },
    whoCanSendMessages: { type: String, enum: ["everyone", "friends", "no-one"], default: "friends" },
    whoCanSendFriendRequests: { type: String, enum: ["everyone", "friends-of-friends", "no-one"], default: "everyone" }
  },
  dnd: {
    enabled: { type: Boolean, default: false },
    start: { type: String, default: "22:00" },
    end: { type: String, default: "07:00" },
    days: { type: [String], default: ["mon", "tue", "wed", "thu", "sun"] },
    timezone: {
      type: String,
      default: DEFAULT_TIMEZONE,
      validate: { validator: isValidIanaTimezone, message: "Time zone must be a valid IANA identifier." }
    }
  },
  blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  theme: { type: String, enum: ["whistler", "ink"], default: "whistler" },
  lastLoginAt: { type: Date, default: null },
  lastSeenAt: { type: Date, default: null },
  pendingEmail: { type: String, trim: true, lowercase: true, maxlength: 254, default: null },
  passwordResetTokenHash: { type: String, default: null, select: false },
  passwordResetExpiresAt: { type: Date, default: null, select: false },
  emailVerificationTokenHash: { type: String, default: null, select: false },
  emailVerificationExpiresAt: { type: Date, default: null, select: false },
  deactivatedAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.models.User || mongoose.model("User", UserSchema);
