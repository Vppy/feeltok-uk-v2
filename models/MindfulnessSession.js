const mongoose = require("mongoose");

const MINDFULNESS_ACTIVITIES = ["Breathing", "Gratitude Pause", "Body Scan", "Intention Setting", "Reflective Journaling"];

const MindfulnessSessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  activity: { type: String, enum: MINDFULNESS_ACTIVITIES, required: true },
  minutes: { type: Number, min: 1, max: 60, required: true },
  status: { type: String, enum: ["in-progress", "completed", "abandoned"], default: "completed", required: true },
  startedAt: { type: Date, default: null },
  completedAt: { type: Date, default: Date.now }
}, { timestamps: true });

MindfulnessSessionSchema.index({ user: 1, completedAt: -1 });
MindfulnessSessionSchema.index(
  { user: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "in-progress" }, name: "mindfulness_one_active_session_per_user" }
);

module.exports = mongoose.models.MindfulnessSession || mongoose.model("MindfulnessSession", MindfulnessSessionSchema);
module.exports.MINDFULNESS_ACTIVITIES = MINDFULNESS_ACTIVITIES;
