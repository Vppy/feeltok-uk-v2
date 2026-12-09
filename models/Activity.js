const mongoose = require("mongoose");

const ActivitySchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  clientId: { type: String, maxlength: 100, default: undefined },
  emotion: {
    type: String,
    enum: ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You", "Deleted"],
    required: true,
    validate: {
      validator(value) {
        return value !== "Deleted" || Boolean(this.deletedAt);
      },
      message: "Deleted is reserved for tombstoned activities."
    }
  },
  message: { type: String, required: true, maxlength: 1200 },
  attachment: { kind: { type: String, enum: ["image", "sticker", "emoji"] }, url: String, value: String },
  acknowledgedAt: { type: Date, default: null },
  editedAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null },
  savedBy: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, savedAt: { type: Date, default: Date.now } }],
  reciprocates: { type: mongoose.Schema.Types.ObjectId, ref: "Activity", default: null },
  visibility: { type: String, enum: ["participants"], default: "participants" }
}, { timestamps: true });

ActivitySchema.index({ recipient: 1, createdAt: -1 });
ActivitySchema.index({ sender: 1, createdAt: -1 });
ActivitySchema.index({ recipient: 1, deletedAt: 1, createdAt: -1 });
ActivitySchema.index({ sender: 1, deletedAt: 1, createdAt: -1 });
ActivitySchema.index({ sender: 1, recipient: 1, clientId: 1 }, { unique: true, partialFilterExpression: { clientId: { $type: "string" } } });
ActivitySchema.index({
  recipient: 1,
  deletedAt: 1,
  acknowledgedAt: 1
});
module.exports = mongoose.models.Activity || mongoose.model("Activity", ActivitySchema);
