const mongoose = require("mongoose");

const AccountDeletionImageCleanupSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  imageIds: [{ type: mongoose.Schema.Types.ObjectId }],
  status: { type: String, enum: ["pending", "processing", "failed"], default: "pending", index: true },
  attempts: { type: Number, min: 0, default: 0 },
  nextAttemptAt: { type: Date, default: Date.now, index: true },
  lockedUntil: { type: Date, default: null },
  lastFailureAt: { type: Date, default: null },
  lastErrorCode: { type: String, maxlength: 80, default: null }
}, { timestamps: true, collection: "accountDeletionImageCleanupJobs" });

AccountDeletionImageCleanupSchema.index({ userId: 1 }, { unique: true });
AccountDeletionImageCleanupSchema.index({ status: 1, nextAttemptAt: 1, lockedUntil: 1 });

module.exports = mongoose.models.AccountDeletionImageCleanup || mongoose.model("AccountDeletionImageCleanup", AccountDeletionImageCleanupSchema);
