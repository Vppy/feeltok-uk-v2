const express = require("express");
const MindfulnessSession = require("../../models/MindfulnessSession");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { enumValue, objectId, plainObject, validationError } = require("../middleware/validation");

const router = express.Router();
const ACTIVITY_MINUTES = {
  Breathing: 3,
  "Gratitude Pause": 4,
  "Body Scan": 8,
  "Intention Setting": 3,
  "Reflective Journaling": 5
};
const POINTS_PER_SESSION = 10;
const MAX_ACTIVE_SESSION_AGE_MS = 24 * 60 * 60 * 1000;
const completedSessionFilter = {
  $or: [{ status: "completed" }, { status: { $exists: false } }]
};

function sessionPayload(session) {
  return { id: String(session._id), name: session.activity, date: session.completedAt, minutes: session.minutes };
}

function activeSessionPayload(session) {
  return {
    id: String(session._id),
    activity: session.activity,
    minutes: session.minutes,
    startedAt: session.startedAt,
    status: session.status
  };
}

function responseError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

async function expireStaleSessions(userId, now = new Date()) {
  const expiredBefore = new Date(now.getTime() - MAX_ACTIVE_SESSION_AGE_MS);
  await MindfulnessSession.updateMany(
    { user: userId, status: "in-progress", startedAt: { $lt: expiredBefore } },
    { $set: { status: "abandoned" } }
  );
}

async function completedTotals(userId) {
  const total = await MindfulnessSession.countDocuments({
    user: userId,
    ...completedSessionFilter
  });
  return { total, points: total * POINTS_PER_SESSION };
}

router.use(requireDatabase, authenticate);

router.get("/sessions", async (req, res) => {
  await expireStaleSessions(req.auth.user._id);
  const [snapshot] = await MindfulnessSession.aggregate([
    { $match: { user: req.auth.user._id } },
    {
      $facet: {
        sessions: [
          { $match: completedSessionFilter },
          { $sort: { completedAt: -1, _id: -1 } },
          { $limit: 100 }
        ],
        totals: [
          { $match: completedSessionFilter },
          { $count: "total" }
        ],
        activeSessions: [
          { $match: { status: "in-progress" } },
          { $limit: 1 }
        ]
      }
    }
  ]);
  const sessions = snapshot?.sessions || [];
  const total = snapshot?.totals?.[0]?.total || 0;
  const activeSession = snapshot?.activeSessions?.[0] || null;
  res.set("Cache-Control", "no-store");
  res.json({
    data: {
      sessions: sessions.map(sessionPayload),
      total,
      points: total * POINTS_PER_SESSION,
      activeSession: activeSession ? activeSessionPayload(activeSession) : null
    }
  });
});

router.post("/sessions/start", async (req, res) => {
  const body = plainObject(req.body || {}, "Mindfulness session");
  if (Object.keys(body).some((key) => key !== "activity")) throw validationError("Mindfulness session input is invalid.");
  const activity = enumValue(body.activity, "Activity", MindfulnessSession.MINDFULNESS_ACTIVITIES);
  const now = new Date();
  await expireStaleSessions(req.auth.user._id, now);

  let activeSession = await MindfulnessSession.findOne({ user: req.auth.user._id, status: "in-progress" }).lean();
  if (activeSession) {
    if (activeSession.activity !== activity) {
      return responseError(res, 409, "SESSION_ALREADY_ACTIVE", "Complete or cancel your active session before starting another.");
    }
    return res.json({ data: { session: activeSessionPayload(activeSession) } });
  }

  let created = true;
  try {
    activeSession = await MindfulnessSession.create({
      user: req.auth.user._id,
      activity,
      minutes: ACTIVITY_MINUTES[activity],
      status: "in-progress",
      startedAt: now,
      completedAt: null
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    created = false;
    activeSession = await MindfulnessSession.findOne({ user: req.auth.user._id, status: "in-progress" }).lean();
    if (!activeSession || activeSession.activity !== activity) {
      return responseError(res, 409, "SESSION_ALREADY_ACTIVE", "Complete or cancel your active session before starting another.");
    }
  }

  res.status(created ? 201 : 200).json({ data: { session: activeSessionPayload(activeSession) } });
});

router.post("/sessions/:id/complete", async (req, res) => {
  const sessionId = objectId(req.params.id, "Session id");
  const body = plainObject(req.body || {}, "Mindfulness completion");
  if (Object.keys(body).length) throw validationError("Mindfulness completion input must be empty.");
  const current = await MindfulnessSession.findOne({ _id: sessionId, user: req.auth.user._id });
  if (!current) return responseError(res, 404, "SESSION_NOT_FOUND", "Mindfulness session not found.");

  let completed = current;
  if (current.status === "in-progress") {
    if (!current.startedAt) return responseError(res, 409, "SESSION_NOT_COMPLETE", "The session start time is unavailable.");
    const now = new Date();
    const eligibleAt = new Date(current.startedAt.getTime() + current.minutes * 60 * 1000);
    if (now < eligibleAt) {
      return responseError(res, 409, "SESSION_NOT_COMPLETE", "The session duration has not elapsed yet.");
    }
    completed = await MindfulnessSession.findOneAndUpdate(
      {
        _id: sessionId,
        user: req.auth.user._id,
        status: "in-progress",
        startedAt: { $lte: new Date(now.getTime() - current.minutes * 60 * 1000) }
      },
      { $set: { status: "completed", completedAt: now } },
      { new: true, runValidators: true }
    );
    if (!completed) {
      completed = await MindfulnessSession.findOne({ _id: sessionId, user: req.auth.user._id });
      if (!completed || completed.status !== "completed") {
        return responseError(res, 409, "SESSION_NOT_COMPLETE", "The session is no longer available to complete.");
      }
    }
  } else if (current.status !== "completed") {
    return responseError(res, 409, "SESSION_NOT_ACTIVE", "This mindfulness session is no longer active.");
  }

  const totals = await completedTotals(req.auth.user._id);
  res.json({ data: { session: sessionPayload(completed), ...totals } });
});

router.post("/sessions/:id/abandon", async (req, res) => {
  const sessionId = objectId(req.params.id, "Session id");
  const body = plainObject(req.body || {}, "Mindfulness cancellation");
  if (Object.keys(body).length) throw validationError("Mindfulness cancellation input must be empty.");
  const current = await MindfulnessSession.findOne({ _id: sessionId, user: req.auth.user._id });
  if (!current) return responseError(res, 404, "SESSION_NOT_FOUND", "Mindfulness session not found.");
  if (current.status === "completed") return responseError(res, 409, "SESSION_ALREADY_COMPLETE", "Completed sessions cannot be cancelled.");

  if (current.status === "in-progress") {
    const abandoned = await MindfulnessSession.findOneAndUpdate(
      { _id: sessionId, user: req.auth.user._id, status: "in-progress" },
      { $set: { status: "abandoned" } },
      { new: true }
    );
    if (!abandoned) {
      const latest = await MindfulnessSession.findOne({ _id: sessionId, user: req.auth.user._id });
      if (!latest) return responseError(res, 404, "SESSION_NOT_FOUND", "Mindfulness session not found.");
      if (latest.status === "completed") return responseError(res, 409, "SESSION_ALREADY_COMPLETE", "Completed sessions cannot be cancelled.");
      if (latest.status !== "abandoned") return responseError(res, 409, "SESSION_NOT_ACTIVE", "This mindfulness session is no longer active.");
    }
  }
  res.json({ data: { sessionId: String(sessionId), abandoned: true } });
});

module.exports = router;
