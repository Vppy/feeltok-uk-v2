const mongoose = require("mongoose");

const InviteSchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true, uppercase: true, maxlength: 80, unique: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  usedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  email: { type: String, trim: true, lowercase: true, maxlength: 254, default: null },
  status: { type: String, enum: ["pending", "used", "expired"], default: "pending", index: true },
  expiresAt: { type: Date, required: true, index: true },
  usedAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.models.Invite || mongoose.model("Invite", InviteSchema);
