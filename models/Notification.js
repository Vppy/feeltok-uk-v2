const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  kind: { type: String, enum: ["activity", "acknowledgement", "message", "invite", "reaction", "system"], required: true },
  entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
  dedupeKey: { type: String, default: null },
  title: { type: String, required: true, maxlength: 120 },
  body: { type: String, default: "", maxlength: 500 },
  readAt: { type: Date, default: null },
  deliveredAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null },
  undoExpiresAt: { type: Date, default: null },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true, autoIndex: false });

NotificationSchema.index({ user: 1, createdAt: -1 });
NotificationSchema.index({ user: 1, deletedAt: 1, createdAt: -1 });
NotificationSchema.index({ user: 1, dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: "string" } } });
module.exports = mongoose.models.Notification || mongoose.model("Notification", NotificationSchema);
