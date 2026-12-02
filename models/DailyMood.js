const mongoose = require("mongoose");

const DAILY_MOODS = ["Happy", "Calm", "Grateful", "Neutral", "Sad", "Stressed"];

const DailyMoodSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  dateKey: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  timezone: { type: String, required: true, maxlength: 100 },
  mood: { type: String, enum: DAILY_MOODS, default: null },
  skipped: { type: Boolean, default: false }
}, { timestamps: true });

DailyMoodSchema.index({ user: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.models.DailyMood || mongoose.model("DailyMood", DailyMoodSchema);
module.exports.DAILY_MOODS = DAILY_MOODS;
