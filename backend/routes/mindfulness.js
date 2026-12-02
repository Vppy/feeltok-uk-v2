const express = require("express");
const MindfulnessSession = require("../../models/MindfulnessSession");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { enumValue, plainObject } = require("../middleware/validation");

const router = express.Router();
const ACTIVITY_MINUTES = {
  "Breathing": 3,
  "Gratitude Pause": 4,
  "Body Scan": 8,
  "Intention Setting": 3,
  "Reflective Journaling": 5
};

function sessionPayload(session) {
  return { id: String(session._id), name: session.activity, date: session.completedAt, minutes: session.minutes };
}

router.use(requireDatabase, authenticate);

router.get("/sessions", async (req, res) => {
  const query = { user: req.auth.user._id };
  const [sessions, total] = await Promise.all([
    MindfulnessSession.find(query).sort({ completedAt: -1 }).limit(100).lean(),
    MindfulnessSession.countDocuments(query)
  ]);
  res.set("Cache-Control", "no-store");
  res.json({ data: { sessions: sessions.map(sessionPayload), total, points: total * 10 } });
});

router.post("/sessions", async (req, res) => {
  const body = plainObject(req.body || {}, "Mindfulness session");
  const activity = enumValue(body.activity, "Activity", MindfulnessSession.MINDFULNESS_ACTIVITIES);
  const session = await MindfulnessSession.create({
    user: req.auth.user._id,
    activity,
    minutes: ACTIVITY_MINUTES[activity],
    completedAt: new Date()
  });
  const total = await MindfulnessSession.countDocuments({ user: req.auth.user._id });
  res.status(201).json({ data: { session: sessionPayload(session), total, points: total * 10 } });
});

module.exports = router;
