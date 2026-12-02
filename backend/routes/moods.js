const express = require("express");
const DailyMood = require("../../models/DailyMood");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { enumValue, plainObject } = require("../middleware/validation");
const { dateKey, timezoneValue } = require("../services/activity-stats");

const router = express.Router();
const MOODS = DailyMood.DAILY_MOODS || ["Happy", "Calm", "Grateful", "Neutral", "Sad", "Stressed"];

function moodPayload(record, timezone, today) {
  return { id: record?._id || null, dateKey: today, timezone, mood: record?.mood || null, skipped: Boolean(record?.skipped), hasRecord: Boolean(record) };
}

async function upsertMood(query, update) {
  try {
    return await DailyMood.findOneAndUpdate(query, update, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return DailyMood.findOneAndUpdate(query, update, { new: true, runValidators: true });
  }
}

router.use(requireDatabase, authenticate);

router.get("/today", async (req, res) => {
  const timezone = timezoneValue(req.query.timezone || "UTC");
  const today = dateKey(new Date(), timezone);
  const record = await DailyMood.findOne({ user: req.auth.user._id, dateKey: today }).lean();
  res.set("Cache-Control", "no-store");
  res.json({ data: moodPayload(record, timezone, today) });
});

router.put("/today", async (req, res) => {
  const body = plainObject(req.body || {}, "Daily mood");
  const mood = enumValue(body.mood, "Mood", MOODS);
  const timezone = timezoneValue(body.timezone || "UTC");
  const today = dateKey(new Date(), timezone);
  const record = await upsertMood({ user: req.auth.user._id, dateKey: today }, { $set: { timezone, mood, skipped: false } });
  const payload = moodPayload(record, timezone, today);
  req.app.get("io")?.to("user:" + req.auth.user._id).emit("mood:updated", payload);
  req.app.get("io")?.to("user:" + req.auth.user._id).emit("dashboard:changed", { source: "mood", dateKey: today });
  res.json({ data: payload });
});

router.post("/today/skip", async (req, res) => {
  const body = plainObject(req.body || {}, "Daily mood");
  const timezone = timezoneValue(body.timezone || "UTC");
  const today = dateKey(new Date(), timezone);
  const record = await upsertMood({ user: req.auth.user._id, dateKey: today }, { $set: { timezone, mood: null, skipped: true } });
  const payload = moodPayload(record, timezone, today);
  req.app.get("io")?.to("user:" + req.auth.user._id).emit("mood:updated", payload);
  req.app.get("io")?.to("user:" + req.auth.user._id).emit("dashboard:changed", { source: "mood", dateKey: today });
  res.json({ data: payload });
});

module.exports = router;
