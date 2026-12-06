const mongoose = require("mongoose");

const FriendshipSchema = new mongoose.Schema({
  userA: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  userB: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, validate: { validator: function (value) { return String(value) === String(this.userA) || String(value) === String(this.userB); }, message: "Requester must be a friendship participant." } },
  status: { type: String, enum: ["pending", "accepted", "declined", "removed"], default: "pending", index: true },
  requestVersion: { type: Number, min: 1, default: 1 },
  respondedAt: { type: Date, default: null }
}, { timestamps: true });

FriendshipSchema.index({ userA: 1, userB: 1 }, { unique: true });
module.exports = mongoose.models.Friendship || mongoose.model("Friendship", FriendshipSchema);
