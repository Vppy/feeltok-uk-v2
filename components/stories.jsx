import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, BookOpen, ChevronDown, Clock3, Heart, Search, Share2, Sparkles, UploadCloud, X } from "lucide-react";
import { apiErrorMessage, assetUrl, createMyStory, deleteMyStory, getMyStoriesResult, getSavedStoriesResult, getStoriesResult, getStoryResult, publishMyStory, toggleStorySaved, updateMyStory, uploadAttachment } from "../lib/api.js";

const h = React.createElement;
const categories = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];
const go = (path) => { history.pushState({}, "", path); dispatchEvent(new PopStateEvent("popstate")); window.scrollTo(0, 0); };
const link = (event, path) => { event.preventDefault(); go(path); };
const slugPath = (story) => `/stories/${encodeURIComponent(story.slug || story.id)}`;
const statusLabel = { draft: "Draft", published: "Published" };

function StoryCard({ story, saved, onSave, onOpen }) {
  return h("article", { className: `curated-card${story.featured ? " curated-card-featured" : ""}` },
    h("button", { className: `curated-card-image category-${categories.indexOf(story.category)}`, type: "button", onClick: onOpen, "aria-label": `Read ${story.title}` },
      story.coverImageUrl ? h("img", { src: assetUrl(story.coverImageUrl), alt: "", loading: "lazy" }) : h("span", { className: "curated-image-art", "aria-hidden": true }, h(Sparkles, { size: 34 })),
      h("span", { className: "story-category" }, story.category),
      h("span", { className: "story-read-time" }, h(Clock3, { size: 13 }), `${story.readTime || 1} min read`)),
    h("div", { className: "curated-card-copy" },
      h("a", { className: "curated-card-title", href: slugPath(story), onClick: (event) => { event.preventDefault(); onOpen(); } }, story.title),
      h("p", null, story.excerpt),
      h("div", { className: "curated-card-footer" }, h("span", null, story.author?.name || "FeelTok Stories"), h("div", { className: "curated-card-actions" }, h("button", { className: "curated-read-link", type: "button", onClick: onOpen }, "Read Story", h(ArrowRight, { size: 15 })), h("button", { className: `curated-save${saved ? " is-saved" : ""}`, type: "button", onClick: onSave, "aria-pressed": Boolean(saved), "aria-label": saved ? `Unsave ${story.title}` : `Save ${story.title}`, title: saved ? "Remove from saved stories" : "Save story" }, saved ? h(BookmarkCheck, { size: 17 }) : h(Bookmark, { size: 17 }))))));
}

function StorySubmission({ user, story, onClose, onSaved, toast }) {
  const initial = story ? { title: story.title, excerpt: story.excerpt, content: story.content, category: story.category, coverImageUrl: story.coverImageUrl || "" } : { title: "", excerpt: "", content: "", category: "Love", coverImageUrl: "" };
  const [form, setForm] = useState(initial), [file, setFile] = useState(null), [preview, setPreview] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false);
  const submissionError = (result) => {
    if (result.error?.code === "AUTH_REQUIRED" || result.error?.code === "SESSION_EXPIRED" || result.error?.code === "SESSION_REVOKED" || result.error?.code === "AUTH_INVALID") {
      return "Your sign-in session is not active on this server. Keep this composer open, sign in to FeelTok in another tab, then retry; your text will stay here.";
    }
    return apiErrorMessage(result);
  };
  useEffect(() => { if (!file) { setPreview(""); return; } const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url); }, [file]);
  const submit = async (event) => {
    event.preventDefault(); const intent = event.nativeEvent.submitter?.value || "draft";
    if (!form.title.trim() || !form.excerpt.trim() || !form.content.trim()) { setError("Add a title, short description, and full story before saving."); return; }
    setBusy(true); setError(""); let coverImageUrl = form.coverImageUrl;
    if (file) { setUploading(true); const result = await uploadAttachment(file, "story"); setUploading(false); if (result.error) { setBusy(false); setError(submissionError(result)); return; } coverImageUrl = result.data.url; }
    const payload = { ...form, coverImageUrl, intent };
    const result = story ? await updateMyStory(story.id, payload) : await createMyStory(payload);
    setBusy(false);
    if (result.error) { setError(submissionError(result)); return; }
    const saved = result.data?.story;
    toast?.(saved?.status === "published" ? "Your story is published." : "Your draft was saved.");
    onSaved(saved); onClose();
  };
  return h("div", { className: "stories-modal-backdrop", role: "presentation", onMouseDown: (event) => { if (event.target === event.currentTarget) onClose(); } },
    h("section", { className: "stories-submission card", role: "dialog", "aria-modal": "true", "aria-labelledby": "story-submit-title", onKeyDown: (event) => { if (event.key === "Escape") onClose(); } },
      h("button", { type: "button", className: "stories-modal-close", onClick: onClose, "aria-label": "Close story form" }, h(X, { size: 19 })),
      h("span", { className: "eyebrow" }, story ? "Revise your story" : "Your voice matters"), h("h2", { id: "story-submit-title", className: "serif" }, story ? "Edit your story" : "Share your story"),
      h("p", { className: "muted" }, `Writing as ${user?.name || "FeelTok member"}. Published stories are visible in the FeelTok collection.`),
      error && h("p", { className: "stories-alert", role: "alert" }, error),
      h("form", { className: "stories-editor", onSubmit: submit },
        h("label", null, "Story title", h("input", { className: "input", autoFocus: true, required: true, maxLength: 140, value: form.title, onChange: (event) => setForm({ ...form, title: event.target.value }) })),
        h("label", null, "Short description", h("textarea", { className: "input", required: true, maxLength: 320, rows: 2, value: form.excerpt, onChange: (event) => setForm({ ...form, excerpt: event.target.value }) })),
        h("label", null, "Emotional category", h("select", { className: "input", value: form.category, onChange: (event) => setForm({ ...form, category: event.target.value }) }, categories.map((item) => h("option", { key: item }, item)))),
        h("label", null, "Your story", h("textarea", { className: "input stories-editor-content", required: true, maxLength: 30000, rows: 9, value: form.content, onChange: (event) => setForm({ ...form, content: event.target.value }), placeholder: "Take your time. What would you like to share?" })),
        h("label", { className: "story-cover-upload" }, h(UploadCloud, { size: 17 }), file?.name || (form.coverImageUrl ? "Cover image added — choose another" : "Add an optional cover image"), h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", onChange: (event) => setFile(event.target.files?.[0] || null) })),
        preview && h("img", { className: "story-upload-preview", src: preview, alt: "Cover image preview" }),
        h("div", { className: "row stories-submit-actions" }, h("button", { type: "submit", value: "draft", className: "btn btn-soft", disabled: busy || uploading }, busy ? "Saving…" : "Save as Draft"), h("button", { type: "submit", value: "publish", className: "btn btn-primary", disabled: busy || uploading }, uploading ? "Uploading…" : busy ? "Saving…" : "Publish Story")))));
}

function MyStories({ items, loading, error, onEdit, onRefresh, onDelete, onPublish }) {
  const rows = items.map((story) => h("article", { className: "my-story-row", key: story.id },
    h("div", null,
      h("div", { className: "my-story-title-row" }, h("h3", null, story.title), h("span", { className: `my-story-status status-${story.status}` }, statusLabel[story.status] || story.status)),
      h("p", null, story.excerpt),
      h("small", null, `${story.category} · Updated ${new Date(story.updatedAt || story.createdAt).toLocaleDateString()}`),
      ),
    h("div", { className: "row my-story-actions" },
      h("button", { className: "btn btn-soft", type: "button", onClick: () => onEdit(story) }, "Edit"),
      story.status === "draft" && h("button", { className: "btn btn-primary", type: "button", onClick: () => onPublish(story) }, "Publish"),
      h("button", { className: "btn btn-danger", type: "button", onClick: () => onDelete(story) }, "Delete"))));
  return h("section", { className: "my-stories-panel card" },
    h("div", { className: "curated-section-title" }, h("div", null, h("span", { className: "eyebrow" }, "Your writing"), h("h2", { className: "serif" }, "My Stories")), h("button", { type: "button", className: "btn btn-soft", onClick: onRefresh }, "Refresh")),
    error && h("p", { className: "curated-error", role: "alert" }, error),
    loading ? h("p", { role: "status" }, "Loading your stories…") : rows.length ? h("div", { className: "my-stories-list" }, rows) : h("p", { className: "muted" }, "You haven’t shared a story yet. Your drafts and published stories will appear here."));
}

function StoriesPage({ toast, user }) {
  const [stories, setStories] = useState([]), [savedIds, setSavedIds] = useState(new Set()), [savedOnly, setSavedOnly] = useState(false), [featuredStory, setFeaturedStory] = useState(null), [trendingStories, setTrendingStories] = useState([]);
  const [query, setQuery] = useState(""), [debouncedQuery, setDebouncedQuery] = useState(""), [category, setCategory] = useState(""), [page, setPage] = useState(1), [hasMore, setHasMore] = useState(false), [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [selected, setSelected] = useState(null), [detailLoading, setDetailLoading] = useState(false), [detailError, setDetailError] = useState(""), [related, setRelated] = useState([]), [progress, setProgress] = useState(0), [shareNotice, setShareNotice] = useState("");
  const [myStories, setMyStories] = useState([]), [myStoriesOpen, setMyStoriesOpen] = useState(false), [myStoriesLoading, setMyStoriesLoading] = useState(false), [myStoriesError, setMyStoriesError] = useState(""), [editor, setEditor] = useState(null);
  const [sort, setSort] = useState("newest"), [readingFilter, setReadingFilter] = useState(""), [fromDate, setFromDate] = useState(""), [toDate, setToDate] = useState("");
  const contentRef = useRef(null);
  const detailSlug = decodeURIComponent(location.pathname.split("/")[2] || "");

  const loadSaved = useCallback(async () => {
    const result = await getSavedStoriesResult({ limit: 100 });
    if (!result.error) setSavedIds(new Set((result.data?.items || []).map((item) => String(item.id))));
  }, []);
  useEffect(() => { const timer = setTimeout(() => setDebouncedQuery(query.trim()), 250); return () => clearTimeout(timer); }, [query]);
  const loadStories = useCallback(async (nextPage = 1, append = false) => {
    setLoading(true); setError("");
    const options = { page: nextPage, limit: 12, category, search: debouncedQuery, sort, from: fromDate, to: toDate, ...(readingFilter === "short" ? { maxReadTime: 3 } : readingFilter === "long" ? { minReadTime: 4 } : {}) };
    const result = savedOnly ? await getSavedStoriesResult({ page: nextPage, limit: 12 }) : await getStoriesResult(options);
    setLoading(false);
    if (result.error) { setError(apiErrorMessage(result)); setStories(append ? (items) => items : []); return; }
    const rows = result.data?.items || [];
    setStories(append ? (items) => [...items, ...rows.filter((row) => !items.some((item) => String(item.id) === String(row.id)))] : rows);
    setHasMore(Boolean(result.data?.hasMore)); setPage(nextPage);
    if (savedOnly) setSavedIds((ids) => new Set([...ids, ...rows.map((item) => String(item.id))]));
    if (!savedOnly && !category && !debouncedQuery && !readingFilter && !fromDate && !toDate && sort === "newest" && nextPage === 1) {
      const [featuredResult, popularResult] = await Promise.all([getStoriesResult({ sort: "popular", limit: 1 }), getStoriesResult({ sort: "popular", limit: 3 })]);
      const featured = featuredResult.error ? null : featuredResult.data?.items?.[0] || null;
      setFeaturedStory(featured ? { ...featured, featured: true } : null);
      setTrendingStories(popularResult.error ? [] : (popularResult.data?.items || []).filter((item) => (item.viewCount || 0) > 0));
    } else { setFeaturedStory(null); setTrendingStories([]); }
  }, [category, debouncedQuery, savedOnly, sort, readingFilter, fromDate, toDate]);
  useEffect(() => { loadStories(1); }, [loadStories]);
  useEffect(() => { loadSaved(); }, [loadSaved]);

  const loadMine = async () => {
    setMyStoriesLoading(true); setMyStoriesError("");
    const result = await getMyStoriesResult({ limit: 100 });
    setMyStoriesLoading(false);
    if (result.error) { setMyStoriesError(apiErrorMessage(result)); return; }
    setMyStories(result.data?.items || []);
  };
  const toggleMyStories = () => { const opening = !myStoriesOpen; setMyStoriesOpen(opening); if (opening) loadMine(); };
  const publishMine = async (story) => {
    const result = await publishMyStory(story.id);
    if (result.error) { setMyStoriesError(apiErrorMessage(result)); return; }
    toast?.("Your story is published."); loadMine();
  };
  const deleteMine = async (story) => {
    if (!window.confirm(`Delete “${story.title}”? This cannot be undone.`)) return;
    const result = await deleteMyStory(story.id);
    if (result.error) { setMyStoriesError(apiErrorMessage(result)); return; }
    toast?.("Story deleted."); loadMine();
  };

  const openStory = useCallback((story) => { go(slugPath(story)); }, []);
  const closeStory = useCallback(() => { go("/stories"); }, []);
  useEffect(() => {
    const update = () => { if (!location.pathname.startsWith("/stories/")) { setSelected(null); setProgress(0); return; } };
    addEventListener("popstate", update); return () => removeEventListener("popstate", update);
  }, []);
  useEffect(() => {
    if (!detailSlug) { setSelected(null); return; }
    let live = true; setDetailLoading(true); setDetailError("");
    getStoryResult(detailSlug).then((result) => {
      if (!live) return; setDetailLoading(false);
      if (result.error) { setSelected(null); setDetailError(apiErrorMessage(result)); return; }
      setSelected(result.data?.story || null); setProgress(Number(localStorage.getItem(`ft-story-progress:${result.data?.story?.id}`) || 0));
    });
    return () => { live = false; };
  }, [detailSlug]);
  useEffect(() => {
    if (!selected) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame); frame = requestAnimationFrame(() => {
        const node = contentRef.current; if (!node) return;
        const box = node.getBoundingClientRect(); const total = node.scrollHeight - innerHeight * 0.48;
        const amount = total <= 0 ? 100 : Math.max(0, Math.min(100, ((innerHeight * 0.48 - box.top) / total) * 100));
        setProgress(amount); localStorage.setItem(`ft-story-progress:${selected.id}`, String(Math.round(amount)));
      });
    };
    addEventListener("scroll", update, { passive: true }); update();
    return () => { removeEventListener("scroll", update); cancelAnimationFrame(frame); };
  }, [selected]);
  useEffect(() => {
    if (!selected) { setRelated([]); return; }
    getStoriesResult({ category: selected.category, limit: 4 }).then((result) => { if (!result.error) setRelated((result.data?.items || []).filter((item) => item.id !== selected.id).slice(0, 3)); });
  }, [selected]);

  const toggleSave = async (story) => {
    const result = await toggleStorySaved(story.id);
    if (result.error) { toast?.(apiErrorMessage(result)); return; }
    setSavedIds((ids) => { const next = new Set(ids); result.data?.isSaved ? next.add(String(story.id)) : next.delete(String(story.id)); return next; });
    if (savedOnly && !result.data?.isSaved) setStories((items) => items.filter((item) => item.id !== story.id));
    toast?.(result.data?.isSaved ? "Saved to My Stories." : "Removed from saved stories.");
  };
  const share = async () => {
    const url = location.href;
    if (navigator.share) {
      try { await navigator.share({ title: selected?.title, text: selected?.excerpt, url }); return; }
      catch (error) { if (error.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); setShareNotice("Link copied"); setTimeout(() => setShareNotice(""), 2200); }
    catch { setShareNotice(`Copy this link: ${url}`); }
  };
  const resetFilters = () => { setQuery(""); setCategory(""); setSavedOnly(false); setSort("newest"); setReadingFilter(""); setFromDate(""); setToDate(""); };
  const showEditorial = !savedOnly && !category && !debouncedQuery && !readingFilter && !fromDate && !toDate && sort === "newest";
  const featured = showEditorial ? featuredStory : null;
  const cards = stories.filter((story) => story.id !== featured?.id);

  if (detailSlug) return h("div", { className: "curated-page curated-detail-page" },
    h("div", { className: "curated-progress", role: "progressbar", "aria-label": "Reading progress", "aria-valuenow": Math.round(progress), "aria-valuemin": 0, "aria-valuemax": 100 }, h("span", { style: { width: `${progress}%` } })),
    h("button", { className: "curated-back", type: "button", onClick: closeStory }, h(ArrowLeft, { size: 16 }), " All stories"),
    detailLoading ? h("p", { className: "curated-state", role: "status" }, "Opening story…") : detailError ? h("section", { className: "curated-state card", role: "alert" }, h("h1", { className: "serif" }, "Story unavailable"), h("p", null, detailError), h("button", { className: "btn btn-primary", onClick: () => getStoryResult(detailSlug).then((result) => result.error ? setDetailError(apiErrorMessage(result)) : setSelected(result.data.story)) }, "Try again")) : selected && h(React.Fragment, null,
      h("header", { className: "curated-detail-hero" }, selected.coverImageUrl && h("img", { src: assetUrl(selected.coverImageUrl), alt: "", className: "curated-detail-cover" }), h("span", { className: "story-category" }, selected.category), h("h1", { className: "serif" }, selected.title), h("p", null, selected.excerpt), h("div", { className: "curated-detail-meta" }, h("span", null, selected.author?.name || "FeelTok Stories"), selected.publishedAt && h("time", { dateTime: selected.publishedAt }, new Date(selected.publishedAt).toLocaleDateString()), h("span", null, h(Clock3, { size: 15 }), `${selected.readTime || 1} min read`), h("button", { className: `curated-detail-action${savedIds.has(String(selected.id)) ? " is-saved" : ""}`, type: "button", onClick: () => toggleSave(selected), "aria-pressed": savedIds.has(String(selected.id)) }, savedIds.has(String(selected.id)) ? h(BookmarkCheck, { size: 17 }) : h(Bookmark, { size: 17 }), savedIds.has(String(selected.id)) ? " Saved" : " Save"), h("button", { className: "curated-detail-action", type: "button", onClick: share }, h(Share2, { size: 16 }), " Share"))),
      h("article", { ref: contentRef, className: "curated-story-body" }, selected.content.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => h("p", { key: index }, paragraph.split("\n").map((line, lineIndex) => h(React.Fragment, { key: lineIndex }, lineIndex > 0 && h("br"), line))))),
      h("div", { className: "curated-share-status", role: "status" }, shareNotice),
      h("section", { className: "curated-related" }, h("div", { className: "curated-section-title" }, h("div", null, h("span", { className: "eyebrow" }, "Keep the warmth going"), h("h2", { className: "serif" }, "Related stories")), h(Heart, { size: 20 })), related.length ? h("div", { className: "curated-grid" }, related.map((story) => h(StoryCard, { key: story.id, story, saved: savedIds.has(String(story.id)), onSave: () => toggleSave(story), onOpen: () => openStory(story) }))) : h("p", { className: "muted" }, "More stories in this collection are coming soon."))));

  return h("div", { className: "curated-page" },
    h("header", { className: "curated-heading" }, h("div", null, h("span", { className: "eyebrow" }, "A little room for connection"), h("h1", { className: "serif" }, "Curated Stories"), h("p", null, "Stories that bring hearts closer together."), h("div", { className: "curated-heading-actions" }, h("button", { className: "btn btn-primary", type: "button", onClick: () => setEditor({ story: null }) }, "Share Stories"), user && h("button", { type: "button", className: `btn btn-soft my-stories-toggle${myStoriesOpen ? " is-open" : ""}`, "aria-expanded": myStoriesOpen, onClick: toggleMyStories }, "My Stories", h(ChevronDown, { size: 15 })))), h("span", { className: "curated-heading-mark", "aria-hidden": true }, h(BookOpen, { size: 30 }))),
    h("div", { className: "curated-tools" }, h("label", { className: "curated-search" }, h(Search, { size: 18, "aria-hidden": true }), h("input", { type: "search", value: query, onChange: (event) => { setQuery(event.target.value); setPage(1); }, placeholder: "Search stories, authors, or words…", "aria-label": "Search story title, author and content" })), h("button", { type: "button", className: `btn ${savedOnly ? "btn-primary" : "btn-soft"}`, "aria-pressed": savedOnly, onClick: () => setSavedOnly((value) => !value) }, savedOnly ? h(BookmarkCheck, { size: 16 }) : h(Bookmark, { size: 16 }), " My Saved Stories")),
    myStoriesOpen && h(MyStories, { items: myStories, loading: myStoriesLoading, error: myStoriesError, onRefresh: loadMine, onEdit: (story) => setEditor({ story }), onDelete: deleteMine, onPublish: publishMine }),
    h("div", { className: "curated-filter-controls" }, h("label", null, "Sort", h("select", { className: "input", value: sort, onChange: (event) => setSort(event.target.value) }, [["newest", "Newest"], ["popular", "Most popular"], ["alpha", "Alphabetical"]].map(([value, label]) => h("option", { key: value, value }, label)))), h("label", null, "Reading time", h("select", { className: "input", value: readingFilter, onChange: (event) => setReadingFilter(event.target.value) }, [["", "Any length"], ["short", "Up to 3 minutes"], ["long", "4 minutes or more"]].map(([value, label]) => h("option", { key: value, value }, label)))), h("label", null, "Published after", h("input", { className: "input", type: "date", value: fromDate, onChange: (event) => setFromDate(event.target.value) })), h("label", null, "Published before", h("input", { className: "input", type: "date", value: toDate, onChange: (event) => setToDate(event.target.value) })), h("button", { type: "button", className: "curated-clear-filters", onClick: resetFilters }, "Reset filters")),
    h("nav", { className: "curated-categories", "aria-label": "Filter stories by emotion" }, h("button", { type: "button", className: !category ? "active" : "", "aria-pressed": !category, onClick: () => setCategory("") }, "All stories"), categories.map((item) => h("button", { type: "button", key: item, className: category === item ? "active" : "", "aria-pressed": category === item, onClick: () => { setCategory(category === item ? "" : item); setPage(1); } }, item))),
    error && h("div", { className: "curated-error", role: "alert" }, h("p", null, error), h("button", { className: "btn btn-soft", onClick: () => loadStories(1) }, "Try again")),
    loading && !stories.length ? h("div", { className: "curated-grid curated-skeletons", role: "status", "aria-label": "Loading stories" }, [1, 2, 3].map((key) => h("div", { className: "curated-skeleton card", key }, h("span"), h("i"), h("i"), h("i")))) : null,
    !loading && !error && !stories.length ? h("section", { className: "curated-state card" }, h(BookOpen, { size: 26 }), h("h2", { className: "serif" }, savedOnly ? "No saved stories yet" : query || category ? "No stories found" : "The collection is taking shape"), h("p", null, savedOnly ? "Save a story that speaks to you and it will be waiting here." : query || category ? "Try a different search or clear the filters." : "Check back soon for thoughtful stories from the FeelTok community."), (savedOnly || query || category) && h("button", { className: "btn btn-soft", onClick: resetFilters }, "Clear filters")) : null,
    featured && !loading && !savedOnly && h("section", { className: "curated-featured" }, h("div", { className: "curated-section-title" }, h("div", null, h("span", { className: "eyebrow" }, "Editor’s pick"), h("h2", { className: "serif" }, "Featured story")), h(Sparkles, { size: 20 })), h(StoryCard, { story: featured, saved: savedIds.has(String(featured.id)), onSave: () => toggleSave(featured), onOpen: () => openStory(featured) })),
    stories.length > 0 && !savedOnly && !query && !category && trendingStories.length > 0 && h("section", { className: "curated-trending" }, h("div", { className: "curated-section-title" }, h("div", null, h("span", { className: "eyebrow" }, "Reader favourites"), h("h2", { className: "serif" }, "Trending stories")), h(Heart, { size: 20 })), h("div", { className: "curated-trending-list" }, trendingStories.map((story, index) => h("button", { type: "button", className: "curated-trending-row", key: story.id, onClick: () => openStory(story) }, h("span", { className: "curated-trending-number" }, String(index + 1).padStart(2, "0")), h("span", null, h("b", null, story.title), h("small", null, `${story.category} · ${story.viewCount || 0} reads`)), h(ArrowRight, { size: 17 }))))),
    stories.length > 0 && h("section", { className: "curated-recent" }, h("div", { className: "curated-section-title" }, h("div", null, h("span", { className: "eyebrow" }, savedOnly ? "Your collection" : "Freshly gathered"), h("h2", { className: "serif" }, savedOnly ? "My Saved Stories" : query || category ? "Story results" : "Recently Published Stories")), h(BookOpen, { size: 20 })), cards.length ? h("div", { className: "curated-grid" }, cards.map((story) => h(StoryCard, { key: story.id, story, saved: savedIds.has(String(story.id)), onSave: () => toggleSave(story), onOpen: () => openStory(story) }))) : featured ? h("p", { className: "muted curated-single-note" }, "More stories will appear here as the collection grows.") : null, hasMore && h("button", { type: "button", className: "btn btn-soft curated-load-more", disabled: loading, onClick: () => loadStories(page + 1, true) }, loading ? "Loading…" : "Load more stories", h(ArrowRight, { size: 16 }))),
    editor && h(StorySubmission, { user, story: editor.story, toast, onClose: () => setEditor(null), onSaved: (saved) => { setMyStoriesOpen(true); loadMine(); if (saved?.status === "published") loadStories(1); } }));
}

export default StoriesPage;
