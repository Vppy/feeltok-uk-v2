const mongoose = require("mongoose");

function isParticipant(value, userA, userB) {
  return String(value) === String(userA) || String(value) === String(userB);
}

const FriendshipSchema = new mongoose.Schema({
  userA: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  userB: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    validate: {
      validator: function (value) {
        if (typeof this?.getUpdate === "function" && typeof this?.getQuery === "function") {
          const query = this.getQuery() || {};
          const update = this.getUpdate() || {};
          const set = update.$set || {};
          const setOnInsert = update.$setOnInsert || {};
          const userA = set.userA ?? setOnInsert.userA ?? update.userA ?? query.userA;
          const userB = set.userB ?? setOnInsert.userB ?? update.userB ?? query.userB;
          if (userA !== undefined || userB !== undefined) {
            return isParticipant(value, userA, userB);
          }
          return false;
        }
        return isParticipant(value, this.userA, this.userB);
      },
      message: "Requester must be a friendship participant."
    }
  },
  status: { type: String, enum: ["pending", "accepted", "declined", "removed"], default: "pending", index: true },
  requestVersion: { type: Number, min: 1, default: 1 },
  respondedAt: { type: Date, default: null }
}, { timestamps: true });

FriendshipSchema.index({ userA: 1, userB: 1 }, { unique: true });
module.exports = mongoose.models.Friendship || mongoose.model("Friendship", FriendshipSchema);
