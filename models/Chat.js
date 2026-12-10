const mongoose = require("mongoose");

const PinnedMessageSchema = new mongoose.Schema({
  message: { type: mongoose.Schema.Types.ObjectId, ref: "Message", required: true },
  pinnedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  pinnedAt: { type: Date, default: Date.now }
}, { _id: false });

const ChatSchema = new mongoose.Schema({
  participants: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], required: true, validate: { validator: (value) => value.length >= 2 && new Set(value.map(String)).size === value.length, message: "A chat needs at least two unique participants." } },
  directKey: { type: String, trim: true, default: undefined },
  pairKey: { type: String, trim: true, default: undefined },
  title: { type: String, trim: true, maxlength: 120, default: null },
  group: { type: Boolean, default: false },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  admins: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], default: [] },
  lastMessageAt: { type: Date, default: null },
  pinnedMessages: { type: [PinnedMessageSchema], default: [], validate: { validator: (value) => new Set((value || []).map((row) => String(row.message))).size === (value || []).length, message: "A message can only be pinned once in a conversation." } },
  settings: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    pinned: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    muted: { type: Boolean, default: false },
    mutedUntil: { type: Date, default: null },
    // "always" is accepted for backwards compatibility but new writes use
    // "forever" so chat and account-level mute labels match.
    muteLabel: { type: String, enum: ["8h", "1w", "forever", "always", null], default: null }
  }]
}, { timestamps: true, autoIndex: false });

ChatSchema.pre("validate", function validateGroupRoles() {
  const participantIds = new Set((this.participants || []).map(String));
  const adminIds = new Set((this.admins || []).map(String));
  if (this.group) {
    const ownerId = this.owner ? String(this.owner) : "";
    if (!ownerId || !participantIds.has(ownerId)) {
      this.invalidate("owner", "A group owner must be a participant.");
    }
    if (!ownerId || !adminIds.has(ownerId)) {
      this.invalidate("admins", "The group owner must be an administrator.");
    }
    if ([...adminIds].some((adminId) => !participantIds.has(adminId))) {
      this.invalidate("admins", "Group administrators must be participants.");
    }
  } else if (this.owner || adminIds.size) {
    this.invalidate("owner", "Direct chats cannot have group owners or administrators.");
  }
});

ChatSchema.index({ participants: 1 });
ChatSchema.index({ participants: 1, lastMessageAt: -1, updatedAt: -1, _id: -1 });
ChatSchema.index({ group: 1, owner: 1 });
ChatSchema.index({ group: 1, admins: 1 });
ChatSchema.index({ directKey: 1 }, { unique: true, partialFilterExpression: { directKey: { $type: "string" } } });
ChatSchema.index({ pairKey: 1 }, { unique: true, sparse: true });
module.exports = mongoose.models.Chat || mongoose.model("Chat", ChatSchema);
