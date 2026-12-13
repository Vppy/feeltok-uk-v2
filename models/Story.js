const mongoose = require("mongoose");

const CATEGORIES = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];

const StorySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  slug: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
  excerpt: { type: String, required: true, trim: true, maxlength: 320 },
  content: { type: String, required: true, trim: true, maxlength: 30000 },
  category: { type: String, enum: CATEGORIES, required: true, index: true },
  coverImageUrl: { type: String, default: "", maxlength: 1000 },
  readTime: { type: Number, default: 1, min: 1, max: 1000 },
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  authorType: { type: String, enum: ["user"], default: "user", required: true },
  status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
  publishedAt: { type: Date, default: null },
  featured: { type: Boolean, default: false, index: true },
  viewCount: { type: Number, default: 0, min: 0 },
  savedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }]
}, { timestamps: true });

StorySchema.index({ status: 1, createdAt: -1 });
StorySchema.index({ savedBy: 1, createdAt: -1 });

module.exports = mongoose.models.Story || mongoose.model("Story", StorySchema);
module.exports.CATEGORIES = CATEGORIES;
