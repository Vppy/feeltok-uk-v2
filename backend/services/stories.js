function slugify(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

function estimateReadTime(content) {
  return Math.max(1, Math.ceil(String(content || "").trim().split(/\s+/).filter(Boolean).length / 220));
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const STORY_STATUSES = ["draft", "published"];

function canUserEditStory(story, userId) {
  return Boolean(story && String(story.author?._id || story.author) === String(userId) && STORY_STATUSES.includes(story.status));
}

function userEditStatus(_story, intent) { return intent === "publish" ? "published" : "draft"; }

function storyPayload(story, viewerId) {
  const item = story.toObject ? story.toObject() : story;
  const savedBy = item.savedBy || [];
  const author = item.author && typeof item.author === "object" ? { id: item.author._id || item.author.id, name: item.author.name, avatarUrl: item.author.avatarUrl } : item.author;
  return {
    id: String(item._id || item.id), title: item.title, slug: item.slug, excerpt: item.excerpt,
    content: item.content, category: item.category, coverImageUrl: item.coverImageUrl || "", author,
    authorType: "user", status: item.status, featured: Boolean(item.featured), viewCount: item.viewCount || 0,
    publishedAt: item.publishedAt,
    readTime: estimateReadTime(item.content), createdAt: item.createdAt, updatedAt: item.updatedAt,
    isSaved: viewerId ? savedBy.some((entry) => String(entry?._id || entry) === String(viewerId)) : false
  };
}

module.exports = { STORY_STATUSES, slugify, estimateReadTime, escapeRegExp, storyPayload, canUserEditStory, userEditStatus };
