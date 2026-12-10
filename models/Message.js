const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema({
  chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true, index: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  clientId: { type: String, required: true },
  body: { type: String, required: true, maxlength: 4000 },
  emotion: { type: String, enum: ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"], default: null },
  attachment: { kind: { type: String, enum: ["image", "sticker", "emoji"] }, url: { type: String, maxlength: 2048 } },
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
  forwardedFrom: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
  editedAt: { type: Date, default: null },
  editVersion: { type: Number, default: 0, min: 0 },
  deletedAt: { type: Date, default: null },
  reactions: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, emotion: { type: String, enum: ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"], default: null }, emoji: { type: String, maxlength: 20, default: null }, createdAt: { type: Date, default: Date.now } }],
  deliveredAt: { type: Date, default: null },
  readBy: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, readAt: Date }]
}, { timestamps: true });

MessageSchema.index({ chat: 1, createdAt: -1 });
MessageSchema.index({ chat: 1, sender: 1, "readBy.user": 1 });
MessageSchema.index({ chat: 1, sender: 1, clientId: 1 }, { unique: true });
MessageSchema.index({ body: "text" });
module.exports = mongoose.models.Message || mongoose.model("Message", MessageSchema);
