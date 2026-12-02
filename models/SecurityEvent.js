const mongoose = require("mongoose");

const SecurityEventSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: ["login_success", "login_failed", "password_changed", "email_change_requested", "session_revoked", "logout_all", "account_deactivated", "account_reactivated", "account_deleted"], required: true },
  session: { type: mongoose.Schema.Types.ObjectId, ref: "Session", default: null },
  ipAddress: { type: String, default: "" },
  userAgent: { type: String, default: "" },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

SecurityEventSchema.index({ user: 1, createdAt: -1 });
module.exports = mongoose.models.SecurityEvent || mongoose.model("SecurityEvent", SecurityEventSchema);
