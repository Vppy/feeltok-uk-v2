const express = require("express");
const crypto = require("crypto");
const QRCode = require("qrcode");
const Invite = require("../../models/Invite");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { objectId, optionalString } = require("../middleware/validation");
const { frontendOrigins } = require("../config/env");

const router = express.Router();
router.use(requireDatabase, authenticate);

function code() {
  return crypto.randomBytes(32).toString("hex");
}

function inviteUrl(req, token) {
  const origin = req.get("origin");
  const base = frontendOrigins.includes(origin) ? origin : frontendOrigins[0];
  const url = new URL("/auth", base);
  url.searchParams.set("join", "1");
  url.searchParams.set("invite", token);
  return url.toString();
}

function invitePayload(req, invite) {
  return {
    id: String(invite._id),
    status: invite.status,
    createdAt: invite.createdAt,
    expiresAt: invite.expiresAt,
    link: inviteUrl(req, invite.code)
  };
}

router.get("/", async (req, res) => {
  await Invite.updateMany({ createdBy: req.auth.user._id, status: "pending", expiresAt: { $lte: new Date() } }, { $set: { status: "expired" } });
  const invites = await Invite.find({ createdBy: req.auth.user._id }).sort({ createdAt: -1 }).lean();
  res.set("Cache-Control", "no-store");
  res.json({ data: invites.map((invite) => invitePayload(req, invite)) });
});

router.post("/", async (req, res) => {
  const invite = await Invite.create({ code: code(), createdBy: req.auth.user._id, email: optionalString(req.body.email, "Email", { max: 254 }) || null, expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) });
  res.set("Cache-Control", "no-store");
  res.status(201).json({ data: invitePayload(req, invite) });
});

router.get("/:id/qr", async (req, res) => {
  const invite = await Invite.findOne({ _id: objectId(req.params.id, "Invite id"), createdBy: req.auth.user._id }).lean();
  if (!invite || invite.status !== "pending" || invite.expiresAt <= new Date()) {
    return res.status(404).json({ error: { code: "INVITE_NOT_AVAILABLE", message: "This invitation link is no longer available." } });
  }
  const qrDataUrl = await QRCode.toDataURL(inviteUrl(req, invite.code), { errorCorrectionLevel: "M", margin: 2, width: 256 });
  res.set("Cache-Control", "no-store");
  res.json({ data: { qrDataUrl } });
});

router.get("/:id", async (req, res) => {
  const invite = await Invite.findOne({ _id: objectId(req.params.id), createdBy: req.auth.user._id }).lean();
  if (!invite) return res.status(404).json({ error: { code: "INVITE_NOT_FOUND", message: "Invite not found." } });
  res.set("Cache-Control", "no-store");
  res.json({ data: invitePayload(req, invite) });
});

module.exports = router;
