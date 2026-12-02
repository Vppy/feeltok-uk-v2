const mongoose = require("mongoose");

const ActivitySchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  emotion: { type: String, enum: ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"], required: true },
  message: { type: String, required: true, maxlength: 1200 },
  attachment: { kind: { type: String, enum: ["image", "sticker", "emoji"] }, url: String, value: String },
  acknowledgedAt: { type: Date, default: null },
  editedAt: { type: Date, default: null },
  savedBy: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, savedAt: { type: Date, default: Date.now } }],
  reciprocates: { type: mongoose.Schema.Types.ObjectId, ref: "Activity", default: null },
  visibility: { type: String, enum: ["participants"], default: "participants" }
}, { timestamps: true });

ActivitySchema.index({ recipient: 1, createdAt: -1 });
ActivitySchema.index({ sender: 1, createdAt: -1 });
module.exports = mongoose.models.Activity || mongoose.model("Activity", ActivitySchema);
