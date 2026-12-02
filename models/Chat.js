const mongoose = require("mongoose");

const ChatSchema = new mongoose.Schema({
  participants: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], required: true, validate: { validator: (value) => value.length >= 2 && new Set(value.map(String)).size === value.length, message: "A chat needs at least two unique participants." } },
  title: { type: String, trim: true, maxlength: 120, default: null },
  group: { type: Boolean, default: false },
  lastMessageAt: { type: Date, default: null }
}, { timestamps: true });

ChatSchema.index({ participants: 1 });
module.exports = mongoose.models.Chat || mongoose.model("Chat", ChatSchema);
