import React, { useEffect, useRef, useState } from "react";
import { apiErrorMessage, assetUrl, getActivitiesResult, getActivityStatsResult, getFriendsResult, getProfileResult, getUserProfileResult, removeFriend, updateProfileResult, uploadAssetResult } from "../lib/api.js";
import Avatar from "./avatar.jsx";
import { connectFeelSocket } from "../lib/socket.js";
import {
  Camera,
  Check,
  Crop,
  Eye,
  Filter,
  Heart,
  Image,
  LineChart,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  User,
  UserRound,
  Users,
  Wind,
  X,
  ZoomIn,
  ZoomOut
} from "lucide-react";

const h = React.createElement;

const EMOTIONS = [
  ["Love", "love", "#A2646A", Heart],
  ["Gratitude", "gratitude", "#D6B294", Sparkles],
  ["Apology", "apology", "#F3C4C6", Wind],
  ["Appreciation", "appreciation", "#C9868D", Star],
  ["Mindfulness", "mindfulness", "#B89A7A", Wind],
  ["Thank You", "thanks", "#E6A4A8", Check]
];

const STATUS_OPTIONS = ["Feeling soft", "Taking a mindful pause", "Open to connection", "A little grateful"];
const STATUS_EXPIRIES = [["today", "Today"], ["24h", "24 hours"], ["forever", "Until changed"]];

function go(path) {
  history.pushState({}, "", path);
  dispatchEvent(new Event("popstate"));
  scrollTo(0, 0);
}

function Dialog({ title, onClose, children, danger = false, eyebrow = "A small next step" }) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  React.useEffect(() => {
    const previous = document.activeElement;
    dialogRef.current?.focus();
    const onKeyDown = (event) => event.key === "Escape" && onCloseRef.current();
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus?.();
    };
  }, []);
  return h(
    "div",
    { className: "fs-modal-backdrop", onMouseDown: (event) => event.target === event.currentTarget && onClose() },
    h(
      "section",
      { className: "fs-modal neu-raised " + (danger ? "fs-modal-danger" : ""), role: "dialog", "aria-modal": "true", "aria-labelledby": "profile-dialog-title", tabIndex: -1, ref: dialogRef },
      h("div", { className: "fs-modal-head" }, h("div", null, h("span", { className: "eyebrow orange" }, eyebrow), h("h2", { id: "profile-dialog-title", className: "serif" }, title)), h("button", { className: "icon-btn", type: "button", "aria-label": "Close dialog", onClick: onClose }, h(X, { size: 18 }))),
      children
    )
  );
}

function PageHeader({ onSettings }) {
  return h("div", { className: "fs-page-heading section-heading" }, h("div", null, h("span", { className: "eyebrow orange" }, "A place that feels like yours"), h("h1", { className: "serif" }, "My profile"), h("p", { className: "muted" }, "Shape the little details that make this space feel like home.")), h("div", { className: "fs-heading-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: onSettings }, h(User, { size: 16 }), " Settings")));
}

function validateImage(event, setError, onValid) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    setError("Choose an image file such as JPG, PNG or WebP.");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    setError("Choose an image smaller than 5 MB.");
    return;
  }
  setError("");
  onValid({ file, url: URL.createObjectURL(file) });
}

function StatCard({ icon: Icon, label, value = "—", detail = "Awaiting account data" }) {
  return h("article", { className: "fs-stat-card neu-raised" }, h("span", { className: "fs-stat-icon" }, h(Icon, { size: 17 })), h("span", { className: "eyebrow" }, label), h("strong", { className: "fs-stat-value" }, value), h("small", { className: "muted" }, detail));
}

function FavoriteEmotion({ favorite, onChange }) {
  const selected = EMOTIONS.find((emotion) => emotion[1] === favorite);
  const options = EMOTIONS.map(([name, key, color, Icon]) => h("button", { className: "fs-emotion-choice " + (key === favorite ? "active" : ""), type: "button", key, onClick: () => onChange(key), "aria-pressed": key === favorite, style: { "--emotion-color": color } }, h(Icon, { size: 16 }), h("span", null, name)));
  return h("section", { className: "fs-section-card neu-raised" }, h("div", { className: "fs-card-heading" }, h("div", null, h("span", { className: "eyebrow" }, "A little signature"), h("h2", { className: "serif" }, "Favourite Hi Six emotion")), h(Heart, { size: 21, className: "fs-heading-icon" })), h("p", { className: "muted fs-card-intro" }, selected ? "This is the feeling you would like people to notice first." : "Choose one emotion to make this profile detail yours."), selected && h("div", { className: "fs-favourite-chip", style: { "--emotion-color": selected[2] } }, h(selected[3], { size: 17 }), h("span", null, "Favourite: ", h("strong", null, selected[0])), h("button", { className: "text-link", type: "button", onClick: () => onChange("") }, "Remove")), h("div", { className: "fs-emotion-choices", role: "group", "aria-label": "Favourite Hi Six emotion" }, options));
}

function StatsPanel({ period, setPeriod, direction, setDirection, stats }) {
  const totals = stats?.[period] || {};
  const distribution = stats?.distributions?.[direction]?.[period] || stats?.distribution || {};
  const max = Math.max(1, ...Object.values(distribution));
  const rows = EMOTIONS.map(([name, key, color, Icon]) => { const value = distribution[name] || distribution[key] || 0; return h("div", { className: "fs-emotion-bar", key }, h("div", { className: "fs-emotion-label" }, h("span", { className: "fs-emotion-dot", style: { background: color } }), h(Icon, { size: 13 }), h("span", null, name), h("b", null, value || "—")), h("div", { className: "fs-bar-track" }, h("i", { style: { width: (value / max * 100) + "%", background: color } }))); });
  const chartBars = EMOTIONS.map(([name, key, color], index) => { const value = distribution[name] || distribution[key] || 0; return h("g", { key, className: "fs-chart-bar" }, h("title", null, name + ": " + value + " " + direction + " feelings"), h("rect", { x: 26 + index * 46, y: 122 - Math.min(110, value * 10), width: 24, height: Math.min(110, value * 10), rx: 8, fill: color })); });
  return h("section", { className: "fs-section-card neu-raised fs-stats-panel" }, h("div", { className: "fs-card-heading" }, h("div", null, h("span", { className: "eyebrow" }, "Personal emotion statistics"), h("h2", { className: "serif" }, "Your Hi Six, at a glance"))), h("div", { className: "fs-segmented", role: "tablist", "aria-label": "Statistics period" }, [["monthly", "Monthly"], ["allTime", "All-time"]].map(([value, label]) => h("button", { key: value, className: period === value ? "active" : "", type: "button", role: "tab", "aria-selected": period === value, onClick: () => setPeriod(value) }, label))), h("div", { className: "fs-stat-grid fs-stat-grid-compact" }, h(StatCard, { icon: Send, label: "Feelings sent", value: totals.sent ? String(totals.sent) : "—", detail: period === "monthly" ? "This month" : "All time" }), h(StatCard, { icon: Heart, label: "Feelings received", value: totals.received ? String(totals.received) : "—", detail: period === "monthly" ? "This month" : "All time" })), h("div", { className: "fs-chart-switch" }, h("span", { className: "eyebrow" }, "Personal activity"), h("div", { className: "fs-segmented small", role: "tablist", "aria-label": "Activity direction" }, [["sent", "Sent"], ["received", "Received"]].map(([value, label]) => h("button", { key: value, className: direction === value ? "active" : "", type: "button", role: "tab", "aria-selected": direction === value, onClick: () => setDirection(value) }, label)))), h("div", { className: "fs-chart-wrap", role: "img", "aria-label": "Empty " + period + " " + direction + " feelings chart" }, h("svg", { className: "fs-chart", viewBox: "0 0 330 150", preserveAspectRatio: "none", "aria-hidden": "true" }, h("line", { x1: 15, y1: 122, x2: 315, y2: 122 }), h("line", { x1: 15, y1: 82, x2: 315, y2: 82 }), h("line", { x1: 15, y1: 42, x2: 315, y2: 42 }), chartBars, EMOTIONS.map(([name, key], index) => h("text", { key, x: 38 + index * 46, y: 142, textAnchor: "middle" }, name.slice(0, 3)))), h("div", { className: "fs-chart-empty" }, h(LineChart, { size: 20 }), stats ? " " + direction + " activity" : " Activity data will appear here once the backend is connected.")), h("div", { className: "fs-breakdown-heading" }, h("span", { className: "eyebrow" }, "Emotion distribution"), h("small", { className: "muted" }, period === "monthly" ? "Monthly view" : "All-time view")), h("div", { className: "fs-emotion-breakdown" }, rows), h("small", { className: "fs-preview-note" }, "Values come from the account activity service."));
}

function ProfileEditor({ profile, onChange, photo, photoPosition, onPhotoChange, onRemovePhoto, onCrop, onSave, onCancel, errors, notice, formRef, saving }) {
  const photoColumn = h("div", { className: "fs-photo-editor" }, h("div", { className: "fs-photo-frame" }, h(Avatar, { name: profile.name || "Profile", image: photo, imageStyle: photoPosition, className: "fs-avatar", large: true }), h("span", { className: "fs-photo-mark" }, h(Camera, { size: 15 }))), h("label", { className: "btn btn-soft fs-upload-button", htmlFor: "profile-photo" }, h(Image, { size: 15 }), photo ? " Change photo" : " Add photo", h("input", { id: "profile-photo", type: "file", accept: "image/png,image/jpeg,image/webp", onChange: onPhotoChange })), photo && h("div", { className: "fs-photo-actions" }, h("button", { className: "text-link", type: "button", onClick: onCrop }, h(Crop, { size: 14 }), " Crop & reposition"), h("button", { className: "text-link", type: "button", onClick: onRemovePhoto }, h(Trash2, { size: 14 }), " Remove")), errors.photo && h("small", { className: "fs-error", role: "alert" }, errors.photo));
  const nameField = h("div", { className: "field" }, h("label", { htmlFor: "profile-display-name" }, "Display name"), h("input", { className: "input", id: "profile-display-name", value: profile.name, maxLength: 70, onChange: (event) => onChange({ ...profile, name: event.target.value }), "aria-invalid": !!errors.name }), errors.name && h("small", { className: "fs-error", role: "alert" }, errors.name));
  const bioField = h("div", { className: "field" }, h("label", { htmlFor: "profile-bio" }, "Bio"), h("textarea", { className: "input", id: "profile-bio", value: profile.bio, maxLength: 180, onChange: (event) => onChange({ ...profile, bio: event.target.value }), "aria-invalid": !!errors.bio }), h("div", { className: "fs-field-footer" }, errors.bio ? h("small", { className: "fs-error", role: "alert" }, errors.bio) : h("small", { className: "muted" }, "A few words about you"), h("small", { className: "muted" }, profile.bio.length, "/180")));
  const header = h("div", { className: "fs-card-heading" }, h("div", null, h("span", { className: "eyebrow" }, "Profile details"), h("h2", { className: "serif" }, "Edit your profile")), h(Camera, { size: 21, className: "fs-heading-icon" }));
  const actions = h("div", { className: "fs-editor-actions" }, h("button", { className: "btn btn-primary", type: "button", onClick: onSave, disabled: saving }, h(Check, { size: 16 }), saving ? " Saving…" : " Save changes"), h("button", { className: "btn btn-plain", type: "button", onClick: onCancel, disabled: saving }, "Cancel"), notice && h("span", { className: "fs-local-note", role: "status" }, notice));
  const form = h("div", { className: "fs-form-grid" }, nameField, bioField, actions);
  return h("section", { className: "fs-section-card neu-raised", ref: formRef }, header, h("div", { className: "fs-editor-layout" }, photoColumn, form));
}

function CoverPicker({ draft, onApply, onCancel, saving }) {
  return h(Dialog, { title: "Review your cover photo", onClose: onCancel, eyebrow: "A wider welcome" }, h("div", { className: "fs-cover-dialog" }, draft && h("div", { className: "fs-cover-preview", style: { backgroundImage: "url(" + draft + ")" } }), h("p", { className: "muted" }, "Review your cover photo before saving."), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: onCancel, disabled: saving }, "Cancel"), h("button", { className: "btn btn-primary", type: "button", onClick: onApply, disabled: saving }, h(Check, { size: 15 }), saving ? " Saving…" : " Use cover photo"))));
}

function CoverSection({ cover, onPick, onRemove, error }) {
  return h("section", { className: "fs-section-card neu-raised fs-cover-section" }, h("div", { className: "fs-card-heading" }, h("div", null, h("span", { className: "eyebrow" }, "A wider welcome"), h("h2", { className: "serif" }, "Profile cover photo")), h(Image, { size: 21, className: "fs-heading-icon" })), h("div", { className: "fs-cover-surface " + (cover ? "has-cover" : ""), style: cover ? { backgroundImage: "url(" + cover + ")" } : undefined }, !cover && h("div", { className: "fs-cover-default" }, h(Sparkles, { size: 24 }), h("span", null, "Your cover photo will live here"))), h("div", { className: "fs-cover-actions" }, h("label", { className: "btn btn-soft", htmlFor: "profile-cover-input" }, h(Image, { size: 15 }), cover ? " Change cover" : " Upload cover"), cover && h("button", { className: "btn btn-plain fs-danger-outline", type: "button", onClick: onRemove }, h(Trash2, { size: 15 }), " Remove")), error && h("small", { className: "fs-error", role: "alert" }, error), h("small", { className: "fs-preview-note" }, "JPG, PNG or WebP · up to 5 MB"));
}

function StatusCard({ status, onEdit, onRemove }) {
  return h("section", { className: "fs-section-card neu-raised" }, h("div", { className: "fs-card-heading" }, h("div", null, h("span", { className: "eyebrow" }, "Right now"), h("h2", { className: "serif" }, "Personal status or mood")), h(Sparkles, { size: 21, className: "fs-heading-icon" })), status ? h("div", { className: "fs-status-current" }, h("span", { className: "fs-status-orb" }, h(Sparkles, { size: 18 })), h("div", null, h("strong", null, status.text), h("small", { className: "muted" }, status.expiryLabel)), h("button", { className: "icon-btn", type: "button", "aria-label": "Edit personal status", onClick: onEdit }, h(Camera, { size: 16 }))) : h("div", { className: "fs-small-empty" }, h(Sparkles, { size: 20 }), h("span", null, "Share a small feeling with the people close to you.")), h("div", { className: "fs-status-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: onEdit }, status ? "Edit status" : "Set a status"), status && h("button", { className: "text-link", type: "button", onClick: onRemove }, h(Trash2, { size: 14 }), " Remove")));
}

function StatusDialog({ onClose, onSave, current }) {
  const [text, setText] = useState(current?.text || "");
  const [expiry, setExpiry] = useState(current?.expiry || "today");
  const submit = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    const expiryLabel = STATUS_EXPIRIES.find((option) => option[0] === expiry)?.[1] || "Until changed";
    onSave({ text: text.trim(), expiry, expiryLabel });
  };
  return h(Dialog, { title: "Set your status", onClose, eyebrow: "A little note to your people" }, h("form", { onSubmit: submit }, h("p", { className: "muted" }, "Choose a mood or write a short status."), h("div", { className: "field" }, h("label", { htmlFor: "profile-status" }, "Status or mood"), h("input", { className: "input", id: "profile-status", value: text, maxLength: 80, onChange: (event) => setText(event.target.value), placeholder: "How are you feeling?" })), h("div", { className: "field" }, h("label", { htmlFor: "profile-status-suggestion" }, "Quick choice"), h("select", { className: "input", id: "profile-status-suggestion", value: STATUS_OPTIONS.includes(text) ? text : "", onChange: (event) => setText(event.target.value) }, h("option", { value: "" }, "Write your own"), STATUS_OPTIONS.map((option) => h("option", { value: option, key: option }, option)))), h("div", { className: "field" }, h("label", { htmlFor: "profile-status-expiry" }, "Show for"), h("select", { className: "input", id: "profile-status-expiry", value: expiry, onChange: (event) => setExpiry(event.target.value) }, STATUS_EXPIRIES.map(([value, label]) => h("option", { value, key: value }, label)))), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: onClose }, "Cancel"), h("button", { className: "btn btn-primary", type: "submit" }, h(Check, { size: 15 }), " Set status"))));
}

function FriendsSection({ onBackendError, onCount }) {
  const [query, setQuery] = useState("");
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [removeId, setRemoveId] = useState(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    const load = () => getFriendsResult().then((result) => {
      if (!active) return;
      if (result.error) return onBackendError?.(apiErrorMessage(result));
      const nextFriends = result.data?.friends || [];
      setFriends(nextFriends);
      onCount?.(nextFriends.length);
    }).finally(() => { if (active) setLoading(false); });
    load();
    const socket = connectFeelSocket();
    socket?.on("friendship:updated", load);
    return () => { active = false; socket?.off("friendship:updated", load); socket?.disconnect(); };
  }, []);
  const visible = friends.filter((friend) => friend.name.toLowerCase().includes(query.toLowerCase()));
  const friendRows = visible.map((friend) => {
    const actions = h("div", { className: "fs-friend-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: () => setSelected(friend) }, h(Eye, { size: 14 }), " View profile"), h("button", { className: "icon-btn fs-danger-icon", type: "button", "aria-label": "Remove " + friend.name, onClick: () => setRemoveId(friend.id) }, h(Trash2, { size: 16 })));
    return h("div", { className: "fs-friend-row", key: friend.id }, h(Avatar, { name: friend.name, image: assetUrl(friend.avatarUrl), className: "fs-avatar" }), h("div", null, h("strong", null, friend.name), h("small", { className: "muted" }, friend.story || "A FeelTok connection")), actions);
  });
  const list = loading ? h("div", { className: "fs-small-empty" }, h(UserRound, { size: 20 }), h("span", null, "Loading friends…")) : visible.length ? h("div", { className: "fs-friends-list" }, friendRows) : h("div", { className: "fs-small-empty" }, h(UserRound, { size: 20 }), h("span", null, query ? "No friends match your search." : "You don't have any friends yet."));
  return h(React.Fragment, null, h("section", { className: "fs-section-card neu-raised" }, h("div", { className: "fs-card-heading" }, h("div", null, h("span", { className: "eyebrow" }, "Your people"), h("h2", { className: "serif" }, "Friends"))), h("div", { className: "fs-preview-inline" }, h(Users, { size: 15 }), " Friend cards are loaded from the account service."), h("div", { className: "fs-search-wrap" }, h(Search, { size: 16 }), h("input", { className: "input", value: query, onChange: (event) => setQuery(event.target.value), placeholder: "Search friends", "aria-label": "Search friends" })), list, notice && h("p", { className: "fs-local-note", role: "status" }, notice)), selected && h(Dialog, { title: selected.name, onClose: () => setSelected(null) }, h("div", { className: "fs-dialog-profile" }, h(Avatar, { name: selected.name, image: assetUrl(selected.avatarUrl), className: "fs-avatar", large: true }), h("p", { className: "muted" }, selected.story || "A FeelTok connection"), h("button", { className: "btn btn-soft", type: "button", onClick: () => setSelected(null) }, "Close"))), removeId && h(Dialog, { title: "Remove friend?", danger: true, onClose: () => setRemoveId(null) }, h("p", null, "This will remove the connection from your account."), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: () => setRemoveId(null) }, "Keep friend"), h("button", { className: "btn btn-danger", type: "button", onClick: async () => { const result = await removeFriend(removeId); if (result.error) return setNotice(apiErrorMessage(result)); setFriends((items) => items.filter((friend) => friend.id !== removeId)); onCount?.(Math.max(0, friends.length - 1)); setRemoveId(null); setNotice("Friend removed."); } }, h(Trash2, { size: 15 }), " Remove friend"))));
}

function ActivitySection({ activities, accountId }) {
  const [filters, setFilters] = useState({ query: "", emotion: "all", from: "", to: "", direction: "sent" });
  const clear = () => setFilters({ query: "", emotion: "all", from: "", to: "", direction: "sent" });
  const hasFilter = Object.values(filters).some((value) => value && value !== "all" && value !== "sent");
  const visible = (activities || []).filter((item) => {
    const participant = filters.direction === "sent" ? item.sender : item.recipient;
    const activityDate = new Date(item.createdAt);
    const from = filters.from ? new Date(filters.from + "T00:00:00") : null;
    const to = filters.to ? new Date(filters.to + "T23:59:59.999") : null;
    return participant?.id && String(participant.id) === String(accountId) && (filters.emotion === "all" || item.emotion?.toLowerCase() === filters.emotion) && (!filters.query || ((item.sender?.name || "") + " " + (item.recipient?.name || "")).toLowerCase().includes(filters.query.toLowerCase())) && (!filters.from || activityDate >= from) && (!filters.to || activityDate <= to);
  });
  const list = visible.length ? h("div", { className: "fs-friends-list" }, visible.map((item) => { const other = filters.direction === "sent" ? item.recipient : item.sender; return h("div", { className: "fs-friend-row", key: item.id }, h(Avatar, { name: other?.name || "Feeling", className: "fs-avatar" }), h("div", null, h("strong", null, item.emotion), h("small", { className: "muted" }, item.message)), h("small", { className: "muted" }, new Date(item.createdAt).toLocaleDateString())); })) : h("div", { className: "fs-small-empty" }, h(Heart, { size: 20 }), h("span", null, hasFilter ? "No feelings match your search yet." : "Your feeling history will appear here once the activity service is connected."));
  return h("section", { className: "fs-section-card neu-raised fs-feeling-search" }, h("div", { className: "fs-card-heading" }, h("div", null, h("span", { className: "eyebrow" }, "Find a moment"), h("h2", { className: "serif" }, "Search feelings")), h(Filter, { size: 21, className: "fs-heading-icon" })), h("p", { className: "muted fs-card-intro" }, "Search the feelings connected to your account."), h("div", { className: "fs-tabs", role: "tablist", "aria-label": "Feeling direction" }, h("button", { className: filters.direction === "sent" ? "active" : "", type: "button", role: "tab", "aria-selected": filters.direction === "sent", onClick: () => setFilters({ ...filters, direction: "sent" }) }, "Sent feelings"), h("button", { className: filters.direction === "received" ? "active" : "", type: "button", role: "tab", "aria-selected": filters.direction === "received", onClick: () => setFilters({ ...filters, direction: "received" }) }, "Received feelings")), h("div", { className: "fs-search-wrap" }, h(Search, { size: 16 }), h("input", { className: "input", value: filters.query, onChange: (event) => setFilters({ ...filters, query: event.target.value }), placeholder: "Search by associated user", "aria-label": "Search by associated user" })), h("div", { className: "fs-filter-grid" }, h("div", { className: "field" }, h("label", { htmlFor: "feeling-emotion-filter" }, "Hi Six emotion"), h("select", { className: "input", id: "feeling-emotion-filter", value: filters.emotion, onChange: (event) => setFilters({ ...filters, emotion: event.target.value }) }, h("option", { value: "all" }, "All emotions"), EMOTIONS.map(([name, key]) => h("option", { value: key, key }, name)))), h("div", { className: "field" }, h("label", { htmlFor: "feeling-from-filter" }, "From"), h("input", { className: "input", id: "feeling-from-filter", type: "date", value: filters.from, onChange: (event) => setFilters({ ...filters, from: event.target.value }) })), h("div", { className: "field" }, h("label", { htmlFor: "feeling-to-filter" }, "To"), h("input", { className: "input", id: "feeling-to-filter", type: "date", value: filters.to, onChange: (event) => setFilters({ ...filters, to: event.target.value }) }))), h("div", { className: "fs-search-actions" }, h("span", { className: "fs-preview-note" }, hasFilter ? "No results match these filters." : (activities?.length ? activities.length + " feelings" : "No feeling activity available.")), hasFilter && h("button", { className: "text-link", type: "button", onClick: clear }, h(X, { size: 14 }), " Clear filters")), list);
}

function ProfilePageContent({ onAccountChange }) {
  const initial = { name: "", bio: "" };
  const [profile, setProfile] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [photo, setPhoto] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPosition, setPhotoPosition] = useState({ objectPosition: "50% 50%", transform: "scale(1)" });
  const [cropDraft, setCropDraft] = useState("");
  const [cropStaged, setCropStaged] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropX, setCropX] = useState(50);
  const [cropY, setCropY] = useState(50);
  const [cover, setCover] = useState("");
  const [coverFile, setCoverFile] = useState(null);
  const [coverDraft, setCoverDraft] = useState("");
  const [coverOpen, setCoverOpen] = useState(false);
  const [imageError, setImageError] = useState("");
  const [saving, setSaving] = useState(false);
  const [coverSaving, setCoverSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [favorite, setFavorite] = useState("");
  const [period, setPeriod] = useState("monthly");
  const [direction, setDirection] = useState("sent");
  const [status, setStatus] = useState(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [friendCount, setFriendCount] = useState(null);
  const [accountId, setAccountId] = useState("");
  const [backendError, setBackendError] = useState("");
  const formRef = useRef(null);
  const previousPhoto = useRef("");
  const previewUrls = useRef(new Set());

  useEffect(() => () => { for (const url of previewUrls.current) URL.revokeObjectURL(url); }, []);

  useEffect(() => {
    const load = () => Promise.all([getProfileResult(), getActivityStatsResult(), getActivitiesResult()]).then(([accountResult, statsResult, activitiesResult]) => {
      const failure = [accountResult, statsResult, activitiesResult].find((result) => result.error);
      if (failure) return setBackendError(apiErrorMessage(failure));
      const account = accountResult.data?.user;
      if (!account) return setBackendError("Please sign in to access your account.");
      onAccountChange?.(account);
      setAccountId(String(account.id || account._id || ""));
      const activityStats = statsResult.data;
      const accountActivities = activitiesResult.data?.items || [];
      const favoriteKey = EMOTIONS.find((emotion) => emotion[0] === account.favoriteEmotion)?.[1] || account.favoriteEmotion || "";
      const nextProfile = { name: account.name || "", bio: account.story || "", createdAt: account.createdAt };
      const avatarPosition = account.avatarPosition || { objectPosition: "50% 50%", zoom: 1 };
      const savedPhoto = assetUrl(account.avatarUrl); previousPhoto.current = savedPhoto; setProfile(nextProfile); setDraft(nextProfile); setPhoto(savedPhoto); setPhotoPosition({ objectPosition: avatarPosition.objectPosition || "50% 50%", transform: "scale(" + (avatarPosition.zoom || 1) + ")" }); setCover(assetUrl(account.coverUrl)); setFavorite(favoriteKey); setStatus(account.status ? { text: account.status.text, expiry: account.status.expiryPreference, expiryLabel: STATUS_EXPIRIES.find((option) => option[0] === account.status.expiryPreference)?.[1] || "Until changed" } : null); setStats(activityStats); setActivities(accountActivities || []);
    }).catch(() => setBackendError("Unable to connect to the server."));
    load();
    const socket = connectFeelSocket();
    const refresh = () => load();
    socket?.on("activity:new", refresh);
    socket?.on("activity:updated", refresh);
    socket?.on("activity:deleted", refresh);
    return () => { socket?.off("activity:new", refresh); socket?.off("activity:updated", refresh); socket?.off("activity:deleted", refresh); socket?.disconnect(); };
  }, []);

  const choosePhoto = (event) => validateImage(event, setImageError, ({ file, url }) => {
    if (photo.startsWith("blob:")) {
      URL.revokeObjectURL(photo);
      previewUrls.current.delete(photo);
    }
    previewUrls.current.add(url);
    setPhotoFile(file);
    setCropDraft(url);
    setCropStaged(true);
    setCropZoom(1);
    setCropX(50);
    setCropY(50);
    setCropOpen(true);
  });
  const applyCrop = () => { setPhoto(cropDraft); setPhotoPosition({ objectPosition: cropX + "% " + cropY + "%", transform: "scale(" + cropZoom + ")" }); setCropStaged(false); setCropOpen(false); };
  const chooseCover = (event) => validateImage(event, setImageError, ({ file, url }) => {
    if (coverDraft.startsWith("blob:")) {
      URL.revokeObjectURL(coverDraft);
      previewUrls.current.delete(coverDraft);
    }
    previewUrls.current.add(url);
    setCoverFile(file);
    setCoverDraft(url);
    setCoverOpen(true);
  });
  const save = async () => {
    if (saving) return;
    const nextErrors = {};
    if (!draft.name.trim()) nextErrors.name = "Add a display name to continue.";
    if (draft.bio.length > 180) nextErrors.bio = "Keep your bio under 180 characters.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    setImageError("");
    setNotice("");
    try {
      let avatarUrl = photo;
      const uploadedPhoto = photoFile ? photo : "";
      if (photoFile) {
        const uploadResult = await uploadAssetResult(photoFile, "avatar");
        if (uploadResult.error) { restorePhotoAfterUploadFailure(); return setImageError(apiErrorMessage(uploadResult)); }
        if (!uploadResult.data?.url) { restorePhotoAfterUploadFailure(); return setImageError("The profile picture upload returned no image reference."); }
        avatarUrl = assetUrl(uploadResult.data.url);
      }
      const zoom = Number(String(photoPosition.transform || "scale(1)").replace("scale(", "").replace(")", "")) || 1;
      const saveResult = await updateProfileResult({ name: draft.name.trim(), story: draft.bio.trim(), avatarUrl: avatarUrl || null, avatarPosition: { objectPosition: photoPosition.objectPosition || "50% 50%", zoom }, coverUrl: cover || null, favoriteEmotion: favorite, status });
      if (saveResult.error) return setNotice(apiErrorMessage(saveResult));
      const saved = saveResult.data?.user;
      if (!saved) return setNotice("Unable to connect to the server.");
      if (uploadedPhoto.startsWith("blob:")) { URL.revokeObjectURL(uploadedPhoto); previewUrls.current.delete(uploadedPhoto); }
      onAccountChange?.(saved);
      setPhoto(assetUrl(saved.avatarUrl));
      previousPhoto.current = assetUrl(saved.avatarUrl);
      setPhotoFile(null);
      setPhotoPosition({ objectPosition: saved.avatarPosition?.objectPosition || photoPosition.objectPosition || "50% 50%", transform: "scale(" + (saved.avatarPosition?.zoom || 1) + ")" });
      setCover(assetUrl(saved.coverUrl));
      setProfile({ name: saved.name, bio: saved.story || "", createdAt: saved.createdAt || profile.createdAt });
      setDraft({ name: saved.name, bio: saved.story || "", createdAt: saved.createdAt || profile.createdAt });
      setNotice("Profile saved.");
    } catch (error) {
      console.error("[profile-image] save failed", error);
      setImageError("The profile picture could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };
  const cancel = () => { setDraft(profile); setErrors({}); setNotice(""); };
  const selected = EMOTIONS.find((emotion) => emotion[1] === favorite);
  const hero = h("section", { className: "fs-profile-hero neu-raised" }, h("div", { className: "fs-profile-cover " + (cover ? "has-cover" : ""), style: cover ? { backgroundImage: "url(" + cover + ")" } : undefined }, !cover && h(Sparkles, { size: 18 }), h("span", null, cover ? "Cover photo" : "A quiet cover awaits")), h("div", { className: "fs-profile-identity" }, h("div", { className: "fs-profile-avatar-wrap" }, h(Avatar, { name: profile.name || "Profile", image: photo, imageStyle: photoPosition, className: "fs-avatar", large: true }), h("span", { className: "fs-online-dot", title: "Account status" })), h("div", null, h("span", { className: "eyebrow orange" }, "A private place to feel closer"), h("h2", { className: "serif" }, profile.name || "Your name"), h("p", { className: "fs-profile-bio" }, profile.bio || "Your bio will appear here."), h("div", { className: "fs-profile-meta" }, h("span", null, "Member since · " + (profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "not available")), selected && h("span", { className: "fs-profile-favourite", style: { "--emotion-color": selected[2] } }, h(selected[3], { size: 12 }), selected[0]), status && h("span", { className: "fs-profile-status" }, h(Sparkles, { size: 12 }), status.text)))), h("button", { className: "btn btn-primary", type: "button", onClick: () => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }) }, h(Camera, { size: 16 }), " Edit profile"));
  const cropControls = h("div", { className: "fs-crop-controls" }, h("label", null, h(ZoomOut, { size: 15 }), " Zoom", h("input", { type: "range", min: "1", max: "2", step: "0.05", value: cropZoom, onChange: (event) => setCropZoom(event.target.value) }), h(ZoomIn, { size: 15 })), h("label", null, "Horizontal", h("input", { type: "range", min: "0", max: "100", value: cropX, onChange: (event) => setCropX(event.target.value) })), h("label", null, "Vertical", h("input", { type: "range", min: "0", max: "100", value: cropY, onChange: (event) => setCropY(event.target.value) })));
  const cropPreview = h("div", { className: "fs-crop-stage" }, h("div", { className: "fs-crop-circle" }, cropDraft && h("img", { src: cropDraft, alt: "Profile crop preview", style: { objectPosition: cropX + "% " + cropY + "%", transform: "scale(" + cropZoom + ")" } })));
  const closeCrop = () => { if (cropStaged && cropDraft.startsWith("blob:")) { URL.revokeObjectURL(cropDraft); previewUrls.current.delete(cropDraft); setPhotoFile(null); setCropDraft(""); setCropStaged(false); } setCropOpen(false); };
  const cropDialog = cropOpen && h(Dialog, { title: "Crop profile picture", onClose: closeCrop, eyebrow: "Frame the feeling" }, h("div", { className: "fs-crop-dialog" }, cropPreview, h("p", { className: "muted" }, "Use the controls to zoom and reposition your picture inside the circle."), cropControls, h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: closeCrop }, "Cancel"), h("button", { className: "btn btn-primary", type: "button", onClick: applyCrop }, h(Check, { size: 15 }), " Apply crop"))));
  const saveFavorite = async (next) => { const result = await updateProfileResult({ favoriteEmotion: next }); if (result.error) return setNotice(apiErrorMessage(result)); setFavorite(next); setNotice("Favourite emotion saved."); };
  const saveStatus = async (next) => { const result = await updateProfileResult({ status: next }); if (result.error) return setNotice(apiErrorMessage(result)); setStatus(next); setStatusOpen(false); setNotice("Status saved."); };
  const removeStatus = async () => { const result = await updateProfileResult({ status: null }); if (result.error) return setNotice(apiErrorMessage(result)); setStatus(null); setNotice("Status removed."); };
  const applyCover = async () => {
    if (coverSaving) return;
    setCoverSaving(true);
    setImageError("");
    try {
      const uploadResult = coverFile ? await uploadAssetResult(coverFile, "cover") : null;
      if (uploadResult?.error) return setImageError(apiErrorMessage(uploadResult));
      if (coverFile && !uploadResult?.data?.url) return setImageError("The cover photo upload returned no image reference.");
      const next = uploadResult?.data?.url ? assetUrl(uploadResult.data.url) : coverDraft;
      const result = await updateProfileResult({ coverUrl: next });
      if (result.error) return setImageError(apiErrorMessage(result));
      if (coverDraft.startsWith("blob:")) { URL.revokeObjectURL(coverDraft); previewUrls.current.delete(coverDraft); }
      setCover(next); setCoverFile(null); setCoverDraft(""); setCoverOpen(false);
    } catch (error) {
      console.error("[cover-image] save failed", error);
      setImageError("The cover photo could not be saved. Please try again.");
    } finally {
      setCoverSaving(false);
    }
  };
  const closeCover = () => {
    if (coverDraft.startsWith("blob:")) {
      URL.revokeObjectURL(coverDraft);
      previewUrls.current.delete(coverDraft);
    }
    setCoverFile(null);
    setCoverDraft("");
    setCoverOpen(false);
  };
  const removeCover = async () => { const result = await updateProfileResult({ coverUrl: null }); if (result.error) return setImageError(apiErrorMessage(result)); setCover(""); };
  const openCrop = () => { const zoom = Number(String(photoPosition.transform || "scale(1)").replace("scale(", "").replace(")", "")) || 1; const [x, y] = (photoPosition.objectPosition || "50% 50%").split(" "); setCropDraft(photo); setCropZoom(zoom); setCropX(Number.parseFloat(x) || 50); setCropY(Number.parseFloat(y) || 50); setCropStaged(false); setCropOpen(true); };
  const restorePhotoAfterUploadFailure = () => { if (photo.startsWith("blob:")) { URL.revokeObjectURL(photo); previewUrls.current.delete(photo); } if (cropDraft.startsWith("blob:") && cropDraft !== photo) { URL.revokeObjectURL(cropDraft); previewUrls.current.delete(cropDraft); } setPhoto(previousPhoto.current); setPhotoFile(null); setCropDraft(""); setCropStaged(false); setCropOpen(false); };
  const removePhoto = () => { if (photo.startsWith("blob:")) { URL.revokeObjectURL(photo); previewUrls.current.delete(photo); } if (cropDraft.startsWith("blob:") && cropDraft !== photo) { URL.revokeObjectURL(cropDraft); previewUrls.current.delete(cropDraft); } previousPhoto.current = ""; setPhoto(""); setPhotoFile(null); setCropDraft(""); setCropStaged(false); };
  return h("div", { className: "feature-page fs-page profile-page" }, h(PageHeader, { onSettings: () => go("/settings") }), (backendError || imageError) && h("div", { className: "fs-page-notice fs-error-notice", role: "alert" }, backendError || imageError), hero, h("div", { className: "fs-profile-actions-row" }, h(CoverSection, { cover, onPick: chooseCover, onRemove: removeCover, error: imageError }), h("input", { id: "profile-cover-input", className: "fs-hidden-input", type: "file", accept: "image/png,image/jpeg,image/webp", onChange: chooseCover })), h("div", { className: "fs-stat-grid" }, h(StatCard, { icon: Send, label: "Feelings sent", value: stats?.allTime?.sent ? String(stats.allTime.sent) : "—", detail: "All time" }), h(StatCard, { icon: Heart, label: "Feelings received", value: stats?.allTime?.received ? String(stats.allTime.received) : "—", detail: "All time" }), h(StatCard, { icon: Users, label: "Friends", value: friendCount === null ? "—" : String(friendCount), detail: friendCount === null ? "Account data" : "Connections" })), h("div", { className: "fs-profile-grid" }, h(ProfileEditor, { profile: draft, onChange: setDraft, photo, photoPosition, onPhotoChange: choosePhoto, onRemovePhoto: removePhoto, onCrop: openCrop, onSave: save, onCancel: cancel, errors, notice, formRef, saving }), h(FavoriteEmotion, { favorite, onChange: saveFavorite })), h("div", { className: "fs-profile-grid" }, h(StatsPanel, { period, setPeriod, direction, setDirection, stats }), h(StatusCard, { status, onEdit: () => setStatusOpen(true), onRemove: removeStatus })), h(ActivitySection, { activities, accountId }), h(FriendsSection, { onBackendError: setBackendError, onCount: setFriendCount }), coverOpen && h(CoverPicker, { draft: coverDraft, onCancel: closeCover, onApply: applyCover, saving: coverSaving }), statusOpen && h(StatusDialog, { current: status, onClose: () => setStatusOpen(false), onSave: saveStatus }), cropDialog);
}

class ProfileErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("[profile-page] render failed", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return h("div", { className: "feature-page fs-page fs-empty-card neu-raised", role: "alert" }, h("div", null, h("h2", { className: "serif" }, "Your profile could not be displayed."), h("p", { className: "muted" }, "The profile editor hit an unexpected error. Your saved account data is unchanged."), h("button", { className: "btn btn-soft", type: "button", onClick: () => this.setState({ error: null }) }, "Try again")));
  }
}

function PublicProfilePage({ userId }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setProfile(null);
    setError("");
    getUserProfileResult(userId).then((result) => {
      if (!active) return;
      if (result.error) return setError(apiErrorMessage(result));
      setProfile(result.data?.user || null);
    }).catch(() => active && setError("Unable to load this profile."));
    return () => { active = false; };
  }, [userId]);
  if (error) return h("div", { className: "feature-page fs-page fs-empty-card neu-raised", role: "alert" }, h("h2", { className: "serif" }, "Profile unavailable"), h("p", { className: "muted" }, error), h("button", { className: "btn btn-soft", type: "button", onClick: () => go("/timeline") }, "Back to Timeline"));
  if (!profile) return h("div", { className: "feature-page fs-page fs-empty-card neu-raised", role: "status" }, h("h2", { className: "serif" }, "Loading profile…"));
  const favorite = EMOTIONS.find((emotion) => emotion[0] === profile.favoriteEmotion || emotion[1] === profile.favoriteEmotion);
  const mutualFriends = profile.mutualFriends || [];
  return h("div", { className: "feature-page fs-page profile-page public-profile-page" },
    h("button", { className: "btn btn-soft public-profile-back", type: "button", onClick: () => go("/timeline") }, "Back to Timeline"),
    h("section", { className: "fs-section-card neu-raised public-profile-hero" },
      h("div", { className: "public-profile-cover", style: profile.coverUrl ? { backgroundImage: `url(${assetUrl(profile.coverUrl)})` } : undefined }),
      h("div", { className: "public-profile-identity" }, h(Avatar, { className: "fs-avatar public-profile-avatar", name: profile.name, src: profile.avatarUrl, large: true }), h("div", null, h("span", { className: "eyebrow orange" }, "FeelTok connection"), h("h1", { className: "serif" }, profile.name), profile.story && h("p", { className: "muted" }, profile.story), profile.status?.text && h("span", { className: "fs-status-pill" }, profile.status.text), mutualFriends.length > 0 && h("p", { className: "muted" }, "Mutual friends: ", mutualFriends.slice(0, 3).map((friend) => friend.name).join(", "), mutualFriends.length > 3 ? ` and ${mutualFriends.length - 3} more` : ""))),
      favorite && h("div", { className: "fs-favourite-chip public-profile-favourite", style: { "--emotion-color": favorite[2] } }, h(favorite[3], { size: 16 }), " Favourite: ", h("strong", null, favorite[0]))
    )
  );
}

function ProfilePage(props) {
  const userId = new URLSearchParams(location.search).get("user");
  return h(ProfileErrorBoundary, null, userId ? h(PublicProfilePage, { userId }) : h(ProfilePageContent, props));
}

export default ProfilePage;
