const express = require("express");
const multer = require("multer");
const mongoose = require("mongoose");
const User = require("../../models/User");
const Activity = require("../../models/Activity");
const Chat = require("../../models/Chat");
const Message = require("../../models/Message");
const Story = require("../../models/Story");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { areFriends, isBlocked } = require("../services/privacy");
const {
  MAX_UPLOAD_BYTES,
  findImage,
  storeUserImage,
  storeAttachmentImage,
  getBucket,
  withUserImageLock
} = require("../services/image-storage");

const router = express.Router();
const downloadRouter = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES } });

router.post("/attachment", requireDatabase, authenticate, upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(422).json({ error: { code: "IMAGE_REQUIRED", message: "Choose a JPG, PNG or WebP image." } });
  const purpose = String(req.body?.purpose || "");
  if (!["activity", "message", "story"].includes(purpose)) return res.status(422).json({ error: { code: "IMAGE_PURPOSE_INVALID", message: "Image purpose is invalid." } });
  const data = await withUserImageLock(req.auth.user._id, () => storeAttachmentImage({ userId: req.auth.user._id, purpose, file: req.file }));
  res.status(201).json({ data });
});

downloadRouter.get("/attachments/:id", requireDatabase, async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) return next();
  const file = await findImage(req.params.id);
  if (!file || file.metadata?.purpose !== "story") return next();
  const url = "/uploads/attachments/" + String(file._id);
  if (!(await Story.exists({ status: "published", coverImageUrl: url }))) return next();
  res.set({ "Content-Type": file.contentType || "application/octet-stream", "Content-Length": String(file.length), "Cache-Control": "public, max-age=300" });
  const stream = getBucket().openDownloadStream(file._id);
  stream.once("error", next);
  stream.pipe(res);
});

downloadRouter.get("/attachments/:id", requireDatabase, authenticate, async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND", message: "Image not found." } });
  const file = await findImage(req.params.id);
  if (!file || !["activity", "message", "story"].includes(file.metadata?.purpose)) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND", message: "Image not found." } });
  const url = "/uploads/attachments/" + String(file._id);
  let permitted = String(file.metadata?.ownerId) === String(req.auth.user._id);
  if (!permitted && file.metadata.purpose === "activity") permitted = Boolean(await Activity.exists({ attachment: { $exists: true }, $or: [{ sender: req.auth.user._id }, { recipient: req.auth.user._id }], "attachment.url": url }));
  if (!permitted && file.metadata.purpose === "message") {
    const message = await Message.findOne({ "attachment.url": url }).select("chat").lean();
    if (message) permitted = Boolean(await Chat.exists({ _id: message.chat, participants: req.auth.user._id }));
  }
  if (!permitted) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND", message: "Image not found." } });
  res.set({ "Content-Type": file.contentType || "application/octet-stream", "Content-Length": String(file.length), "Cache-Control": "private, max-age=300" });
  const stream = getBucket().openDownloadStream(file._id);
  stream.once("error", next);
  stream.pipe(res);
});

router.post("/image", requireDatabase, authenticate, upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(422).json({ error: { code: "IMAGE_REQUIRED", message: "Choose a JPG, PNG or WebP image." } });
  const purpose = String(req.body?.purpose || "");
  if (!["avatar", "cover"].includes(purpose)) return res.status(422).json({ error: { code: "IMAGE_PURPOSE_INVALID", message: "Image purpose is invalid." } });
  const data = await withUserImageLock(req.auth.user._id, () => storeUserImage({ userId: req.auth.user._id, purpose, file: req.file }));
  res.status(201).json({ data });
});

downloadRouter.get("/:id", requireDatabase, authenticate, async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND", message: "Image not found." } });
  const file = await findImage(req.params.id);
  if (!file) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND", message: "Image not found." } });
  const owner = await User.findOne({ _id: file.metadata?.ownerId, deletedAt: null, deactivatedAt: null }).select("privacy blockedUsers");
  if (!owner || isBlocked(req.auth.user, owner._id) || isBlocked(owner, req.auth.user._id)) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND", message: "Image not found." } });
  const isOwner = String(owner._id) === String(req.auth.user._id);
  const visibility = owner.privacy?.profileVisibility || "friends";
  const visible = isOwner || visibility === "everyone" || (visibility === "friends" && await areFriends(req.auth.user._id, owner._id));
  if (!visible) return res.status(404).json({ error: { code: "IMAGE_NOT_FOUND", message: "Image not found." } });
  res.set({
    "Content-Type": file.contentType || "application/octet-stream",
    "Content-Length": String(file.length),
    "Cache-Control": isOwner ? "private, no-store" : "private, max-age=300"
  });
  const stream = getBucket().openDownloadStream(file._id);
  stream.once("error", next);
  stream.pipe(res);
});

module.exports = { router, downloadRouter };
