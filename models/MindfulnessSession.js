const mongoose = require("mongoose");

const MINDFULNESS_ACTIVITIES = ["Breathing", "Gratitude Pause", "Body Scan", "Intention Setting", "Reflective Journaling"];

const MindfulnessSessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  activity: { type: String, enum: MINDFULNESS_ACTIVITIES, required: true },
  minutes: { type: Number, min: 1, max: 60, required: true },
  completedAt: { type: Date, required: true, default: Date.now }
}, { timestamps: true });

MindfulnessSessionSchema.index({ user: 1, completedAt: -1 });

module.exports = mongoose.models.MindfulnessSession || mongoose.model("MindfulnessSession", MindfulnessSessionSchema);
module.exports.MINDFULNESS_ACTIVITIES = MINDFULNESS_ACTIVITIES;
