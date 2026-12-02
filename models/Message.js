const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema({
  chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true, index: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  clientId: { type: String, required: true },
  body: { type: String, required: true, maxlength: 4000 },
  emotion: { type: String, enum: ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"], default: null },
  attachment: { kind: { type: String, enum: ["image", "sticker", "emoji"] }, url: { type: String, maxlength: 2048 } },
  deliveredAt: { type: Date, default: null },
  readBy: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, readAt: Date }]
}, { timestamps: true });

MessageSchema.index({ chat: 1, createdAt: -1 });
MessageSchema.index({ chat: 1, sender: 1, clientId: 1 }, { unique: true });
module.exports = mongoose.models.Message || mongoose.model("Message", MessageSchema);
