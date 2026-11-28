const mongoose = require("mongoose");

const SessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  userAgent: { type: String, default: "" },
  browser: { type: String, default: "" },
  operatingSystem: { type: String, default: "" },
  ipAddress: { type: String, default: "" },
  current: { type: Boolean, default: false },
  lastActiveAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null, index: true },
  revokedReason: { type: String, default: null }
}, { timestamps: true });

SessionSchema.index({ user: 1, revokedAt: 1, expiresAt: 1 });
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
module.exports = mongoose.models.Session || mongoose.model("Session", SessionSchema);
