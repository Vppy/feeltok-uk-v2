const mongoose = require("mongoose");

const PinnedMessageSchema = new mongoose.Schema({
  message: { type: mongoose.Schema.Types.ObjectId, ref: "Message", required: true },
  pinnedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  pinnedAt: { type: Date, default: Date.now }
}, { _id: false });

const ChatSchema = new mongoose.Schema({
  participants: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], required: true, validate: { validator: (value) => value.length >= 2 && new Set(value.map(String)).size === value.length, message: "A chat needs at least two unique participants." } },
  directKey: { type: String, trim: true, default: undefined },
  title: { type: String, trim: true, maxlength: 120, default: null },
  group: { type: Boolean, default: false },
  lastMessageAt: { type: Date, default: null },
  pinnedMessages: { type: [PinnedMessageSchema], default: [], validate: { validator: (value) => new Set((value || []).map((row) => String(row.message))).size === (value || []).length, message: "A message can only be pinned once in a conversation." } },
  settings: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    pinned: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    muted: { type: Boolean, default: false },
    mutedUntil: { type: Date, default: null },
    muteLabel: { type: String, enum: ["8h", "1w", "always", null], default: null }
  }]
}, { timestamps: true });

ChatSchema.index({ participants: 1 });
ChatSchema.index({ participants: 1, lastMessageAt: -1, updatedAt: -1, _id: -1 });
ChatSchema.index({ directKey: 1 }, { unique: true, partialFilterExpression: { directKey: { $type: "string" } } });
module.exports = mongoose.models.Chat || mongoose.model("Chat", ChatSchema);
