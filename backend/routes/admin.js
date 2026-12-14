const express = require("express");
const Activity = require("../../models/Activity");
const Invite = require("../../models/Invite");
const User = require("../../models/User");
const { requireDatabase } = require("../config/db");
const { authenticate, publicUser } = require("../middleware/auth");

const router = express.Router();
const EMOTIONS = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];

function requireSuperAdmin(req, res, next) {
  const roles = (req.auth?.user?.roles || []).map((role) => String(role).toLowerCase());
  if (!roles.includes("superadmin")) {
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "Superadmin access is required." },
    });
  }
  return next();
}

router.use(requireDatabase, authenticate, requireSuperAdmin);

router.get("/overview", async (req, res, next) => {
  try {
    const rangeParam = String(req.query.range || "30d");
    const days = rangeParam === "7d" ? 7 : rangeParam === "90d" ? 90 : 30;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      totalActivities,
      activitiesInRange,
      totalInvites,
      usedInvites,
      pendingInvites,
      emotionAgg,
      dailyAgg,
      recentRaw,
    ] = await Promise.all([
      User.countDocuments({ deletedAt: null }),
      User.countDocuments({ deletedAt: null, lastSeenAt: { $gte: since } }),
      Activity.countDocuments({}),
      Activity.countDocuments({ createdAt: { $gte: since } }),
      Invite.countDocuments({}),
      Invite.countDocuments({ status: "used" }),
      Invite.countDocuments({ status: "pending" }),
      Activity.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: "$emotion", count: { $sum: 1 } } },
      ]),
      Activity.aggregate([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Activity.find({})
        .sort({ createdAt: -1 })
        .limit(8)
        .populate("sender", "name email")
        .populate("recipient", "name email")
        .lean(),
    ]);

    const emotionCounts = Object.fromEntries(EMOTIONS.map((e) => [e, 0]));
    emotionAgg.forEach((row) => {
      if (emotionCounts[row._id] !== undefined) emotionCounts[row._id] = row.count;
    });

    const recentActivities = recentRaw.map((item) => ({
      id: item._id,
      sender: item.sender?.name || "Unknown",
      recipient: item.recipient?.name || "Unknown",
      emotion: item.emotion,
      message: item.message,
      date: item.createdAt,
    }));

    res.json({
      data: {
        range: rangeParam,
        stats: {
          totalUsers,
          activeUsers,
          totalActivities,
          activitiesInRange,
          totalInvites,
          usedInvites,
          pendingInvites,
        },
        emotionDistribution: EMOTIONS.map((name) => ({
          name,
          count: emotionCounts[name],
        })),
        activitySeries: dailyAgg.map((d) => ({ date: d._id, count: d.count })),
        inviteFunnel: {
          sent: totalInvites,
          used: usedInvites,
          active: activeUsers,
        },
        recentActivities,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/activities", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 12));
    const search = String(req.query.search || "").trim();
    const emotion = String(req.query.emotion || "").trim();
    const dateFrom = req.query.dateFrom ? new Date(String(req.query.dateFrom)) : null;
    const dateTo = req.query.dateTo ? new Date(String(req.query.dateTo)) : null;
    const sortDir = req.query.sortDir === "asc" ? 1 : -1;

    const filter = {};
    if (EMOTIONS.includes(emotion)) filter.emotion = emotion;
    if (dateFrom && !Number.isNaN(dateFrom.getTime())) {
      filter.createdAt = { ...(filter.createdAt || {}), $gte: dateFrom };
    }
    if (dateTo && !Number.isNaN(dateTo.getTime())) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      filter.createdAt = { ...(filter.createdAt || {}), $lte: end };
    }
    if (search) {
      filter.message = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    }

    const [total, items] = await Promise.all([
      Activity.countDocuments(filter),
      Activity.find(filter)
        .sort({ createdAt: sortDir })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("sender", "name email")
        .populate("recipient", "name email")
        .lean(),
    ]);

    res.json({
      data: {
        total,
        page,
        limit,
        items: items.map((item) => ({
          id: item._id,
          sender: item.sender?.name || "Unknown",
          recipient: item.recipient?.name || "Unknown",
          emotion: item.emotion,
          message: item.message,
          date: item.createdAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/users", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const search = String(req.query.search || "").trim();
    const filter = { deletedAt: null };
    if (search) {
      const rx = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
      filter.$or = [{ name: rx }, { email: rx }];
    }

    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    res.json({
      data: {
        total,
        page,
        limit,
        items: users.map((u) => publicUser(u)),
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
