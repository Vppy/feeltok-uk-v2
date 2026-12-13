const test = require("node:test");
const assert = require("node:assert/strict");
const Story = require("../../models/Story");
const { STORY_STATUSES, slugify, estimateReadTime, escapeRegExp, storyPayload, canUserEditStory, userEditStatus } = require("../services/stories");

test("story model limits categories and publication states", () => {
  assert.deepEqual(Story.schema.path("category").enumValues, ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"]);
  assert.deepEqual(Story.schema.path("status").enumValues, STORY_STATUSES);
  assert.equal(Story.schema.path("title").isRequired, true);
  assert.equal(Story.schema.path("slug").options.unique, true);
  assert.equal(Story.schema.path("readTime").options.min, 1);
  assert.deepEqual(Story.schema.path("authorType").enumValues, ["user"]);
});

test("story slugs are lowercase, readable and URL safe", () => {
  assert.equal(slugify("  A Thank-You, at Dawn! "), "a-thank-you-at-dawn");
  assert.equal(slugify("Crème brûlée"), "creme-brulee");
});

test("reading time rounds up at 220 words per minute", () => {
  assert.equal(estimateReadTime("A short story."), 1);
  assert.equal(estimateReadTime(Array(221).fill("word").join(" ")), 2);
});

test("search text is escaped and payload excludes internal saved-user records", () => {
  assert.equal(escapeRegExp("a+b (c)"), "a\\+b \\(c\\)");
  const payload = storyPayload({ _id: "story-id", title: "A story", slug: "a-story", excerpt: "Short", content: "Full text", category: "Love", status: "published", savedBy: ["viewer-id", "other-id"] }, "viewer-id");
  assert.equal(payload.isSaved, true);
  assert.equal(payload.content, "Full text");
  assert.equal("savedBy" in payload, false);
});

test("users can edit or delete only their own drafts and published stories", () => {
  assert.equal(canUserEditStory({ author: "owner", status: "draft" }, "owner"), true);
  assert.equal(canUserEditStory({ author: "owner", status: "published" }, "owner"), true);
  assert.equal(canUserEditStory({ author: "someone-else", status: "draft" }, "owner"), false);
  assert.equal(canUserEditStory({ author: "owner", status: "archived" }, "owner"), false);
});

test("users can publish directly without an admin review state", () => {
  assert.equal(userEditStatus({ status: "draft" }, "publish"), "published");
  assert.equal(userEditStatus({ status: "published" }, "publish"), "published");
  assert.equal(userEditStatus({ status: "draft" }, "draft"), "draft");
});
