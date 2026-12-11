const express = require("express");
const mongoose = require("mongoose");
const Story = require("../../models/Story");
const User = require("../../models/User");
const { requireDatabase } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { dateValue, enumValue, pagination, requireString } = require("../middleware/validation");
const { CATEGORIES } = require("../../models/Story");
const { assertOwnedAttachment } = require("../services/image-storage");
const { STORY_STATUSES, canUserEditStory, estimateReadTime, escapeRegExp, slugify, storyPayload, userEditStatus } = require("../services/stories");

const router = express.Router();
router.use(requireDatabase);

function inputError(message) {
  const error = new Error(message); error.statusCode = 422; error.code = "VALIDATION_ERROR"; return error;
}

function storyInput(body, { partial = false } = {}) {
  const input = {};
  if (!partial || body.title !== undefined) input.title = requireString(body.title, "Title", { max: 140 });
  if (!partial || body.excerpt !== undefined) input.excerpt = requireString(body.excerpt, "Description", { max: 320 });
  if (!partial || body.content !== undefined) input.content = requireString(body.content, "Story content", { max: 30000 });
  if (!partial || body.category !== undefined) input.category = enumValue(body.category, "Category", CATEGORIES);
  if (body.coverImageUrl !== undefined) {
    if (typeof body.coverImageUrl !== "string" || body.coverImageUrl.length > 1000) throw inputError("Cover image URL is invalid.");
    const url = body.coverImageUrl.trim();
    if (url && !/^\/uploads\/stories\/[a-f\d]{24}$/i.test(url)) {
      let parsed;
      try { parsed = new URL(url); } catch { throw inputError("Cover image URL is invalid."); }
      if (parsed.protocol !== "https:" || !parsed.hostname) throw inputError("Cover image must be HTTPS or an uploaded FeelTok story image.");
    }
    input.coverImageUrl = url;
  }
  if (input.content !== undefined) input.readTime = estimateReadTime(input.content);
  return input;
}

async function uniqueSlug(title, excludeId) {
  const base = slugify(title) || "story";
  let slug = base, suffix = 2;
  while (await Story.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) slug = `${base}-${suffix++}`;
  return slug;
}

function pageNumber(value) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, 100000) : 1;
}

function searchFilter(query, search) {
  if (!search) return Promise.resolve();
  const expression = escapeRegExp(String(search).trim().slice(0, 100));
  if (!expression) return Promise.resolve();
  return User.find({ name: { $regex: expression, $options: "i" }, deletedAt: null }).select("_id").limit(50).lean().then((authors) => {
    query.$or = [
      { title: { $regex: expression, $options: "i" } },
      { excerpt: { $regex: expression, $options: "i" } },
      { content: { $regex: expression, $options: "i" } },
      { author: { $in: authors.map((author) => author._id) } }
    ];
  });
}

function applyPublicFilters(query, params) {
  if (params.category) query.category = enumValue(params.category, "Category", CATEGORIES);
  if (params.minReadTime || params.maxReadTime) {
    query.readTime = {};
    for (const [key, operator] of [["minReadTime", "$gte"], ["maxReadTime", "$lte"]]) {
      if (!params[key]) continue;
      const value = Number(params[key]);
      if (!Number.isSafeInteger(value) || value < 1 || value > 1000) throw inputError("Reading time filter is invalid.");
      query.readTime[operator] = value;
    }
  }
  if (params.from || params.to) {
    query.publishedAt = {};
    if (params.from) query.publishedAt.$gte = dateValue(params.from, "From date");
    if (params.to) {
      const end = dateValue(params.to, "To date");
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(params.to))) end.setHours(23, 59, 59, 999);
      query.publishedAt.$lte = end;
    }
  }
}

async function listPublished(req, res) {
  const { limit } = pagination(req.query);
  const page = pageNumber(req.query.page);
  const query = { status: "published" };
  applyPublicFilters(query, req.query);
  await searchFilter(query, req.query.search);
  if (req.query.exclude && mongoose.isValidObjectId(req.query.exclude)) query._id = { $ne: req.query.exclude };
  const sorts = {
    popular: { viewCount: -1, publishedAt: -1 },
    alpha: { title: 1 },
    alphabetical: { title: 1 },
    featured: { viewCount: -1, publishedAt: -1 },
    newest: { publishedAt: -1 },
    recent: { publishedAt: -1 }
  };
  const sort = sorts[req.query.sort] || sorts.newest;
  const [stories, total] = await Promise.all([
    Story.find(query).sort(sort).skip((page - 1) * limit).limit(limit).populate("author", "name avatarUrl").lean(),
    Story.countDocuments(query)
  ]);
  res.json({ data: { items: stories.map((story) => storyPayload(story)), page, hasMore: page * limit < total, total } });
}

router.get("/featured", async (req, res) => {
  const stories = await Story.find({ status: "published" }).sort({ viewCount: -1, publishedAt: -1 }).limit(1).populate("author", "name avatarUrl").lean();
  res.json({ data: { items: stories.map((story) => storyPayload({ ...story, featured: true })) } });
});

router.get("/mine", authenticate, async (req, res) => {
  const { limit } = pagination(req.query);
  const page = pageNumber(req.query.page);
  const query = { author: req.auth.user._id };
  if (req.query.status) query.status = enumValue(req.query.status, "Status", STORY_STATUSES);
  const [stories, total] = await Promise.all([
    Story.find(query).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).populate("author", "name avatarUrl").lean(),
    Story.countDocuments(query)
  ]);
  res.json({ data: { items: stories.map((story) => storyPayload(story, req.auth.user._id)), page, hasMore: page * limit < total, total } });
});

router.post("/mine", authenticate, async (req, res) => {
  const input = storyInput(req.body);
  if (input.coverImageUrl?.startsWith("/uploads/attachments/")) await assertOwnedAttachment({ url: input.coverImageUrl, userId: req.auth.user._id, purpose: "story" });
  const intent = req.body.intent || "draft";
  if (!["draft", "publish"].includes(intent)) throw inputError("Choose whether to save a draft or publish the story.");
  input.slug = await uniqueSlug(input.title);
  input.author = req.auth.user._id;
  input.authorType = "user";
  input.status = intent === "publish" ? "published" : "draft";
  input.publishedAt = input.status === "published" ? new Date() : null;
  const story = await Story.create(input);
  await story.populate("author", "name avatarUrl");
  res.status(201).json({ data: { story: storyPayload(story, req.auth.user._id) } });
});

router.patch("/mine/:id", authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw inputError("Story id is invalid.");
  const story = await Story.findOne({ _id: req.params.id, author: req.auth.user._id });
  if (!story) return res.status(404).json({ error: { code: "STORY_NOT_FOUND", message: "Your story was not found." } });
  if (!canUserEditStory(story, req.auth.user._id)) return res.status(409).json({ error: { code: "STORY_NOT_EDITABLE", message: "This story cannot be edited." } });
  const input = storyInput(req.body, { partial: true });
  if (input.coverImageUrl?.startsWith("/uploads/attachments/")) await assertOwnedAttachment({ url: input.coverImageUrl, userId: req.auth.user._id, purpose: "story" });
  if (input.title && input.title !== story.title) input.slug = await uniqueSlug(input.title, story._id);
  const intent = req.body.intent || "draft";
  if (!["draft", "publish"].includes(intent)) throw inputError("Choose whether to save a draft or publish the story.");
  Object.assign(story, input);
  story.status = userEditStatus(story, intent);
  story.publishedAt = story.status === "published" ? story.publishedAt || new Date() : null;
  await story.save();
  await story.populate("author", "name avatarUrl");
  res.json({ data: { story: storyPayload(story, req.auth.user._id) } });
});

router.post("/mine/:id/publish", authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw inputError("Story id is invalid.");
  const story = await Story.findOne({ _id: req.params.id, author: req.auth.user._id });
  if (!story) return res.status(404).json({ error: { code: "STORY_NOT_FOUND", message: "Your story was not found." } });
  if (story.status === "published") return res.status(409).json({ error: { code: "STORY_ALREADY_PUBLISHED", message: "This story is already published." } });
  story.status = "published"; story.publishedAt = new Date();
  await story.save(); await story.populate("author", "name avatarUrl");
  res.json({ data: { story: storyPayload(story, req.auth.user._id) } });
});
router.delete("/mine/:id", authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw inputError("Story id is invalid.");
  const story = await Story.findOneAndDelete({ _id: req.params.id, author: req.auth.user._id });
  if (!story) return res.status(404).json({ error: { code: "STORY_NOT_FOUND", message: "Your story was not found." } });
  res.json({ data: { id: String(story._id), deleted: true } });
});

router.get("/saved", authenticate, async (req, res) => {
  const { limit } = pagination(req.query); const page = pageNumber(req.query.page);
  const stories = await Story.find({ status: "published", savedBy: req.auth.user._id }).sort({ publishedAt: -1 }).skip((page - 1) * limit).limit(limit).populate("author", "name avatarUrl").lean();
  const total = await Story.countDocuments({ status: "published", savedBy: req.auth.user._id });
  res.json({ data: { items: stories.map((story) => storyPayload(story, req.auth.user._id)), page, hasMore: page * limit < total } });
});

router.get("/", listPublished);

router.post("/:id/save", authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw inputError("Story id is invalid.");
  const query = { _id: req.params.id, status: "published" };
  if (!await Story.exists(query)) return res.status(404).json({ error: { code: "STORY_NOT_FOUND", message: "Story not found." } });
  const removed = await Story.updateOne({ ...query, savedBy: req.auth.user._id }, { $pull: { savedBy: req.auth.user._id } });
  let isSaved = false;
  if (!removed.modifiedCount) { await Story.updateOne(query, { $addToSet: { savedBy: req.auth.user._id } }); isSaved = true; }
  res.json({ data: { id: req.params.id, isSaved } });
});

router.get("/:slug", async (req, res) => {
  const key = String(req.params.slug).slice(0, 140);
  const selector = mongoose.isValidObjectId(key) ? { $or: [{ _id: key }, { slug: key }] } : { slug: key };
  const story = await Story.findOneAndUpdate({ ...selector, status: "published" }, { $inc: { viewCount: 1 } }, { new: true }).populate("author", "name avatarUrl").lean();
  if (!story) return res.status(404).json({ error: { code: "STORY_NOT_FOUND", message: "Story not found." } });
  res.json({ data: { story: storyPayload(story) } });
});

module.exports = router;
