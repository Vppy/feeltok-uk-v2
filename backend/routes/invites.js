const express = require("express");
const crypto = require("crypto");
const Invite = require("../../models/Invite");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { objectId, optionalString } = require("../middleware/validation");

const router = express.Router();
router.use(requireDatabase, authenticate);

function code() {
  return "FEEL-" + crypto.randomBytes(3).toString("hex").toUpperCase();
}

router.get("/", async (req, res) => {
  const invites = await Invite.find({ createdBy: req.auth.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ data: invites.map((invite) => ({ ...invite, id: invite._id })) });
});

router.post("/", async (req, res) => {
  const invite = await Invite.create({ code: code(), createdBy: req.auth.user._id, email: optionalString(req.body.email, "Email", { max: 254 }) || null, expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) });
  res.status(201).json({ data: { ...invite.toObject(), id: invite._id } });
});

router.get("/:id", async (req, res) => {
  const invite = await Invite.findOne({ _id: objectId(req.params.id), createdBy: req.auth.user._id }).lean();
  if (!invite) return res.status(404).json({ error: { code: "INVITE_NOT_FOUND", message: "Invite not found." } });
  res.json({ data: { ...invite, id: invite._id } });
});

module.exports = router;
