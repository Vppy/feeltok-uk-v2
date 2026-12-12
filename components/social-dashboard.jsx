import React, { useCallback, useEffect, useRef, useState } from "react";
import { Activity, Bell, ImagePlus, MessageCircle, RotateCw, Send, Check, UserPlus, X } from "lucide-react";
import { acknowledgeActivity, apiErrorMessage, reciprocateActivity, assetUrl, getActivitiesResult, getActivityStatsResult, getChatsResult, getDailyMoodResult, getFriendsResult, getNotificationsResult, getProfileResult, getUnreadCountResult, sendFeeling, setDailyMood, skipDailyMood, updateNotification, uploadAttachment } from "../lib/api.js";
import Avatar from "./avatar.jsx";
import FriendDiscovery from "./friend-discovery.jsx";
import { connectFeelSocket } from "../lib/socket.js";

const h = React.createElement;
const emotions = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];
const colours = { Love: "#A2646A", Gratitude: "#D6B294", Apology: "#F3C4C6", Appreciation: "#C9868D", Mindfulness: "#B89A7A", "Thank You": "#E6A4A8" };
const stamp = (value) => value ? new Date(value).toLocaleString() : "";

const dailyMoods = [
  { name: "Happy", emoji: "😊", message: "Let that bright feeling have a little room today." },
  { name: "Calm", emoji: "🌿", message: "There is no rush. Keep moving at your own pace." },
  { name: "Grateful", emoji: "✨", message: "Notice the small good things that are already here." },
  { name: "Neutral", emoji: "🌤️", message: "A steady day is still a meaningful day." },
  { name: "Sad", emoji: "🌧️", message: "Be gentle with yourself; you do not have to carry it alone." },
  { name: "Stressed", emoji: "🫧", message: "Take one small breath and one small step at a time." }
];

function browserTimezone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; }
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function Dashboard({ toast }) {
  const [data, setData] = useState({ loading: true, error: "", chatError: "", notificationError: "", profile: null, stats: null, activities: [], friends: [], chats: [], notifications: [], unread: 0 });
  const [emotion, setEmotion] = useState("Love"); const [recipient, setRecipient] = useState(""); const [message, setMessage] = useState(""); const [quickFile, setQuickFile] = useState(null); const [sending, setSending] = useState(false);
  const [timezone] = useState(browserTimezone);
  const [moodRecord, setMoodRecord] = useState(null); const [moodModalOpen, setMoodModalOpen] = useState(false); const [moodDraft, setMoodDraft] = useState(""); const [moodBusy, setMoodBusy] = useState(false);
  const loadRef = useRef(null); const loadInFlight = useRef(false); const refreshPending = useRef(false); const refreshTimer = useRef(null); const promptedDate = useRef(""); const sendInFlight = useRef(false); const sendClientIds = useRef(new Map());
  const load = useCallback(async () => {
    if (loadInFlight.current) { refreshPending.current = true; return; }
    loadInFlight.current = true;
    setData((old) => ({ ...old, loading: true, error: "" }));
    try {
      const [profile, stats, sentActivity, receivedActivity, friendList, chatList, noticeList, unreadResult, moodResult] = await Promise.all([getProfileResult(), getActivityStatsResult({ timezone }), getActivitiesResult({ limit: 4, direction: "sent" }), getActivitiesResult({ limit: 4, direction: "received" }), getFriendsResult(), getChatsResult(), getNotificationsResult({ limit: 5 }), getUnreadCountResult(), getDailyMoodResult(timezone)]);
      const failure = [profile, stats, sentActivity, receivedActivity, friendList].find((result) => result.error);
      if (failure) { setData((old) => ({ ...old, loading: false, error: apiErrorMessage(failure) })); return; }
      setData({ loading: false, error: "", chatError: chatList.error ? apiErrorMessage(chatList) : "", notificationError: noticeList.error ? apiErrorMessage(noticeList) : unreadResult.error ? apiErrorMessage(unreadResult) : "", profile: profile.data?.user, stats: stats.data, activities: [...new Map([...(sentActivity.data?.items || []), ...(receivedActivity.data?.items || [])].map((item) => [item.id, item])).values()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), friends: friendList.data?.friends || [], chats: chatList.data?.chats || [], notifications: noticeList.data?.items || [], unread: unreadResult.data?.count || 0 });
      const availableFriends = friendList.data?.friends || [];
      setRecipient((old) => availableFriends.some((friend) => String(friend._id) === String(old)) ? old : availableFriends[0]?._id || "");
      if (!moodResult.error) {
        const record = moodResult.data;
        setMoodRecord(record);
        if (record?.hasRecord) promptedDate.current = record.dateKey;
        else if (record?.dateKey && promptedDate.current !== record.dateKey) { promptedDate.current = record.dateKey; setMoodDraft(""); setMoodModalOpen(true); }
      }
    } finally {
      loadInFlight.current = false;
      if (refreshPending.current) {
        refreshPending.current = false;
        clearTimeout(refreshTimer.current);
        refreshTimer.current = setTimeout(() => { refreshTimer.current = null; loadRef.current?.(); }, 0);
      }
    }
  }, [timezone]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadRef.current = load; }, [load]);
  useEffect(() => {
    let timer;
    const scheduleNextDayCheck = () => {
      const next = new Date();
      next.setHours(24, 0, 0, 250);
      timer = setTimeout(() => { loadRef.current?.(); scheduleNextDayCheck(); }, Math.max(1000, next.getTime() - Date.now()));
    };
    scheduleNextDayCheck();
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    const socket = connectFeelSocket();
    if (!socket) return undefined;
    const refresh = () => {
      clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => { refreshTimer.current = null; loadRef.current?.(); }, 160);
    };
    const events = ["activity:new", "activity:updated", "activity:deleted", "activity:saved", "notification:new", "notification:deleted", "notifications:changed", "notifications:unread-count", "conversation:updated", "friendship:updated", "dashboard:changed"];
    events.forEach((event) => socket.on(event, refresh));
    const moodUpdated = (record) => { setMoodRecord(record); if (record?.hasRecord) { promptedDate.current = record.dateKey; setMoodModalOpen(false); } refresh(); };
    socket.on("mood:updated", moodUpdated); socket.on("connect", refresh);
    return () => { events.forEach((event) => socket.off(event, refresh)); socket.off("mood:updated", moodUpdated); socket.off("connect", refresh); clearTimeout(refreshTimer.current); refreshTimer.current = null; socket.disconnect(); };
  }, []);
  const scheduleRefresh = () => {
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => { refreshTimer.current = null; loadRef.current?.(); }, 160);
  };
  const send = async (event) => { event.preventDefault(); if (!recipient) return toast?.("Add a friend before sending a feeling."); if ((!message.trim() && !quickFile) || sendInFlight.current) return; sendInFlight.current = true; setSending(true); let attachment; if (quickFile) { const upload = await uploadAttachment(quickFile, "activity"); if (upload.error) { setSending(false); sendInFlight.current = false; return toast?.(apiErrorMessage(upload)); } attachment = { kind: "image", url: upload.data.url }; } const clientKey = `${recipient}|${emotion}|${message.trim()}|${quickFile ? `${quickFile.name}:${quickFile.size}:${quickFile.lastModified}` : ""}`; const clientId = sendClientIds.current.get(clientKey) || crypto.randomUUID(); sendClientIds.current.set(clientKey, clientId); const result = await sendFeeling({ recipientId: recipient, clientId, emotion, message: message.trim() || "Shared an image.", ...(attachment ? { attachment } : {}) }); setSending(false); sendInFlight.current = false; if (result.error) return toast?.(apiErrorMessage(result)); sendClientIds.current.delete(clientKey); setMessage(""); setQuickFile(null); toast?.("Your feeling was sent."); scheduleRefresh(); };
  const acknowledge = async (item) => { const result = await acknowledgeActivity(item.id); if (result.error) return toast?.(apiErrorMessage(result)); setData((old) => ({ ...old, activities: old.activities.map((row) => row.id === item.id ? { ...row, acknowledgedAt: result.data?.acknowledgedAt } : row) })); scheduleRefresh(); };
  const openNotification = async (notice) => { if (!notice.readAt) { const result = await updateNotification(notice.id, "read"); if (result.error) return toast?.(apiErrorMessage(result)); setData((old) => ({ ...old, unread: Math.max(0, old.unread - 1), notifications: old.notifications.map((item) => item.id === notice.id ? { ...item, readAt: new Date().toISOString() } : item) })); } const path = notice.kind === "message" ? `/chat?conversation=${encodeURIComponent(notice.entityId || "")}` : notice.kind === "activity" || notice.kind === "acknowledgement" ? "/timeline" : "/notifications"; history.pushState({}, "", path); dispatchEvent(new PopStateEvent("popstate")); scheduleRefresh(); };
  const reciprocate = async (item) => { const result = await reciprocateActivity(item.id, { emotion: item.emotion, message: "Returning the feeling." }); if (result.error) return toast?.(apiErrorMessage(result)); toast?.("A feeling back, sent."); scheduleRefresh(); };
  const openMoodModal = () => { setMoodDraft(moodRecord?.mood || ""); setMoodModalOpen(true); };
  const saveMood = async () => {
    if (!moodDraft) return;
    setMoodBusy(true); const result = await setDailyMood(moodDraft, timezone); setMoodBusy(false);
    if (result.error) return toast?.(apiErrorMessage(result));
    setMoodRecord(result.data); promptedDate.current = result.data.dateKey; setMoodModalOpen(false); toast?.("Your mood was saved privately.");
  };
  const skipMood = async () => {
    setMoodBusy(true); const result = await skipDailyMood(timezone); setMoodBusy(false);
    if (result.error) return toast?.(apiErrorMessage(result));
    setMoodRecord(result.data); promptedDate.current = result.data.dateKey; setMoodModalOpen(false);
  };
  const user = data.profile || {}; const stats = data.stats || {};
  const currentMood = dailyMoods.find((item) => item.name === moodRecord?.mood) || null;
  const emotionIndex = Number(stats.emotionIndex ?? user.emotionIndex);
  const safeEmotionIndex = Number.isFinite(emotionIndex) ? Math.min(100, Math.max(0, emotionIndex)) : 0;
  const openTimeline = (query = {}) => { const params = new URLSearchParams(query); history.pushState({}, "", `/timeline${params.toString() ? `?${params}` : ""}`); dispatchEvent(new PopStateEvent("popstate")); };
  const dailyRows = Array.from({ length: 7 }, (_, index) => { const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - index)); const key = localDateKey(date); const row = (stats.daily || []).find((item) => item._id === key) || {}; return { key, label: date.toLocaleDateString(undefined, { weekday: "short" }), sent: row.sent || 0, received: row.received || 0 }; });
  const dailyMax = Math.max(1, ...dailyRows.map((item) => item.sent + item.received));
  const recentSent = data.activities.filter((item) => String(item.sender?.id) === String(user._id)).slice(0, 4);
  const recentReceived = data.activities.filter((item) => String(item.recipient?.id) === String(user._id)).slice(0, 4);
  const activityRows = (rows, received) => rows.length ? rows.map((item) => {
    const deleted = Boolean(item.isDeleted || item.deletedAt);
    return h("article", { key: item.id, className: "home-activity-row" },
      h("span", { className: "home-emotion-mark", style: { color: "#2A1A1D", background: `${colours[item.emotion] || "#B8AEB0"}45` } }, deleted ? "—" : (item.emotion || "?").slice(0, 1)),
      h("div", { className: "home-activity-copy" },
        h("b", null, received ? `From ${item.sender?.name}` : `To ${item.recipient?.name}`),
        h("p", null, deleted ? "This feeling is no longer available." : item.message),
        h("small", { className: "muted" }, stamp(item.createdAt)),
        !deleted && item.attachment?.url && h("img", { src: assetUrl(item.attachment.url), alt: "Feeling attachment", className: "home-activity-image" }),
        h("button", { type: "button", className: "home-view-activity", onClick: () => { history.pushState({}, "", `/timeline?activityId=${encodeURIComponent(item.id)}`); dispatchEvent(new PopStateEvent("popstate")); } }, "View in Timeline")),
      received && !deleted && h("div", { className: "home-activity-actions" },
        !item.acknowledgedAt && h("button", { className: "btn btn-soft home-ack", onClick: () => acknowledge(item) }, h(Check, { size: 14 }), " Acknowledge"),
        h("button", { className: "btn btn-soft home-ack", onClick: () => reciprocate(item) }, "Reciprocate")));
  }) : h("div", { className: "home-empty" }, h("p", null, received ? "No feelings received yet." : "No feelings sent yet."));
  const periodRows = [["This week", stats.weekly], ["This month", stats.monthly]];
  const moodCard = h("section", { className: "card home-card home-mood-card" },
    h("div", { className: "between home-section-heading" }, h("div", null, h("div", { className: "eyebrow" }, "A small check-in"), h("h2", { className: "serif" }, "Today’s mood")), h("span", { className: "home-mood-private" }, "Private")),
    currentMood ? h("div", { className: "home-mood-current" }, h("span", { className: "home-mood-emoji", role: "img", "aria-label": currentMood.name }, currentMood.emoji), h("div", null, h("strong", null, currentMood.name), h("p", null, currentMood.message))) : h("div", { className: "home-mood-empty" }, h("span", { className: "home-mood-emoji", "aria-hidden": true }, "♡"), h("p", null, "No mood selected yet. Take a moment whenever you’re ready.")),
    h("button", { type: "button", className: "btn btn-soft home-mood-button", onClick: openMoodModal }, currentMood ? "Change mood" : "Check in")
  );
  const moodModal = moodModalOpen && h("div", { className: "home-mood-backdrop", role: "presentation" },
    h("section", { className: "home-mood-modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "daily-mood-title" },
      h("div", { className: "home-mood-modal-heading" }, h("span", { className: "home-mood-modal-spark", "aria-hidden": true }, "✦"), h("h2", { id: "daily-mood-title", className: "serif" }, "How are you feeling today?"), h("p", null, "Take a little moment for yourself.")),
      h("div", { className: "home-mood-options", role: "group", "aria-label": "Choose today's mood" }, dailyMoods.map((mood) => h("button", { type: "button", key: mood.name, className: `home-mood-option${moodDraft === mood.name ? " selected" : ""}`, "aria-pressed": moodDraft === mood.name, onClick: () => setMoodDraft(mood.name) }, h("span", { className: "home-mood-option-emoji", role: "img", "aria-label": mood.name }, mood.emoji), h("span", null, mood.name)))),
      h("div", { className: "home-mood-modal-actions" }, h("button", { type: "button", className: "btn btn-primary", disabled: moodBusy || !moodDraft, onClick: saveMood }, moodBusy ? "Saving…" : "Continue"), h("button", { type: "button", className: "home-mood-skip", disabled: moodBusy, onClick: skipMood }, "Skip for now"))
    )
  );
  return h("div", { className: "social-dashboard home-page" },
    h("section", { className: "ink-hero home-hero" }, h("div", { className: "row home-greeting" }, h(Avatar, { className: "avatar large home-avatar", name: user.name || "Your profile", src: user.avatarUrl }), h("div", null, h("div", { className: "eyebrow" }, new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })), h("h1", { className: "serif", style: { fontSize: 34, margin: "3px 0" } }, "Welcome", user.name ? `, ${user.name.split(" ")[0]}` : "", "."), h("span", { style: { opacity: .7, fontSize: 13 } }, "A little feeling can go a long way."))), h("button", { className: "btn btn-soft home-refresh", onClick: load, disabled: data.loading }, h(RotateCw, { size: 15 }), data.loading ? "Updating…" : "Refresh")),
    data.error && h("div", { className: "card", role: "alert" }, data.error, " ", h("button", { className: "btn btn-soft", onClick: load }, h(RotateCw, { size: 15 }), " Retry")),
    data.loading && h("section", { className: "card home-loading-card", role: "status", "aria-label": "Loading dashboard" }, h("span", { className: "home-loading-orb" }), h("div", null, h("b", null, "Gathering your FeelTok moments"), h("small", null, "Loading profile, activity and connections…")), h("div", { className: "home-loading-bars" }, h("i"), h("i"), h("i"))),
    !data.loading && !data.error && h(React.Fragment, null,
      moodCard,
      h("div", { className: "home-dashboard-grid" },
        h("section", { className: "card neu-raised index-card home-card home-index-card" }, h("div", { className: "eyebrow" }, "Your Emotions Index"), h("h2", { className: "serif" }, "Emotional engagement"), h("p", { className: "muted small" }, "A reflection of your emotional engagement over time."), h("div", { className: "ring", role: "img", "aria-label": `Emotions Index ${safeEmotionIndex} out of 100` }, h("svg", { viewBox: "0 0 120 120", "aria-hidden": true }, h("circle", { className: "track", cx: 60, cy: 60, r: 50 }), h("circle", { className: "progress", cx: 60, cy: 60, r: 50, style: { strokeDasharray: 314, strokeDashoffset: 314 * (1 - safeEmotionIndex / 100) } })), h("div", { className: "ring-value" }, h("strong", null, safeEmotionIndex), h("small", null, "index")))),
        h("section", { className: "card home-card home-stats-card" }, h("div", { className: "eyebrow" }, "Your activity"), h("div", { className: "home-stat-pair" }, h("div", null, h("b", null, stats.allTime?.sent ?? "—"), h("span", null, "Feelings sent")), h("div", null, h("b", null, stats.allTime?.received ?? "—"), h("span", null, "Received")), h("div", null, h("b", null, stats.allTime?.acknowledged ?? "—"), h("span", null, "Acknowledged"))), h("div", { className: "home-period-stats" }, periodRows.map(([label, row]) => h("div", { className: "home-period-row", key: label }, h("span", null, label), h("strong", null, `${row?.sent ?? 0} sent · ${row?.received ?? 0} received`)))), h("div", { className: "emotion-breakdown" }, emotions.map((name) => h("button", { type: "button", key: name, className: "emotion-breakdown-row", onClick: () => openTimeline({ emotion: name }), "aria-label": `View ${name} feelings on Timeline` }, h("span", { className: "emotion-breakdown-label" }, h("i", { className: "emotion-breakdown-dot", style: { background: colours[name] }, "aria-hidden": "true" }), name), h("b", null, (stats.distribution || {})[name] || 0))))),
        h("section", { className: "card home-card home-weekly-card" }, h("div", { className: "between home-section-heading" }, h("div", null, h("div", { className: "eyebrow" }, "Last seven days"), h("h2", { className: "serif" }, "Weekly activity")), h(Activity, { size: 18 })), h("div", { className: "home-weekly-chart", role: "img", "aria-label": "Daily feelings sent and received over the last seven days" }, dailyRows.map((day) => h("div", { className: "home-weekly-day", key: day.key, "aria-label": `${day.label}: ${day.sent} sent, ${day.received} received` }, h("div", { className: "home-weekly-track" }, h("i", { className: "home-weekly-sent", style: { height: `${day.sent ? Math.max(8, day.sent / dailyMax * 100) : 2}%` } }), h("i", { className: "home-weekly-received", style: { height: `${day.received ? Math.max(8, day.received / dailyMax * 100) : 2}%` } })), h("small", null, day.label)))), h("div", { className: "home-weekly-legend" }, h("span", null, h("i", { className: "sent-dot" }), "Sent"), h("span", null, h("i", { className: "received-dot" }), "Received"))),
        h("section", { className: "card" }, h("div", { className: "between" }, h("h2", { className: "serif" }, "Send a feeling"), h(Send, { size: 18 })), data.friends.length ? h("form", { onSubmit: send }, h("label", { className: "field" }, h("span", null, "To"), h("select", { className: "input", value: recipient, onChange: (event) => setRecipient(event.target.value) }, data.friends.map((friend) => h("option", { key: friend._id, value: friend._id }, friend.name)))), h("label", { className: "field" }, h("span", null, "Feeling"), h("select", { className: "input", value: emotion, onChange: (event) => setEmotion(event.target.value) }, emotions.map((name) => h("option", { key: name }, name)))), h("textarea", { className: "input", maxLength: 1200, value: message, onChange: (event) => setMessage(event.target.value), placeholder: "Write a little something…" }), h("div", { className: "home-quick-tools" }, h("small", { className: "muted", "aria-live": "polite" }, `${message.length}/1200`), h("label", { className: "timeline-upload" }, h(ImagePlus, { size: 15 }), " Add image", h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", onChange: (event) => setQuickFile(event.target.files?.[0] || null) })), quickFile && h("span", { className: "muted" }, quickFile.name, " ", h("button", { type: "button", className: "home-file-remove", onClick: () => setQuickFile(null), "aria-label": "Remove image" }, h(X, { size: 13 })))), h("div", { className: "row home-quick-actions" }, h("button", { className: "btn btn-soft", type: "button", disabled: sending, onClick: () => { setMessage(""); setQuickFile(null); } }, "Cancel"), h("button", { className: "btn btn-primary", disabled: sending || (!message.trim() && !quickFile) }, sending ? "Sending…" : "Send feeling"))) : h(React.Fragment, null, h("p", { className: "muted" }, "You do not have any accepted friends yet. Find someone below, then send a feeling after they accept your request."), h("button", { type: "button", className: "btn btn-soft", onClick: () => document.getElementById("home-add-people")?.scrollIntoView({ behavior: "smooth", block: "center" }) }, h(UserPlus, { size: 15 }), " Find people to connect"))),
        h("section", { className: "card home-card home-conversations" }, h("div", { className: "between home-section-heading" }, h("div", null, h("div", { className: "eyebrow" }, "Keep in touch"), h("h2", { className: "serif" }, "Recent conversations"), h("small", { className: "muted" }, data.chats.reduce((sum, chat) => sum + Number(chat.unreadCount || 0), 0), " unread messages")), h(MessageCircle, { size: 19 })), data.chatError ? h("p", { className: "home-section-error", role: "alert" }, data.chatError) : data.chats.length ? data.chats.slice(0, 4).map((chat) => h("button", { key: chat._id, className: "home-conversation-row", onClick: () => { history.pushState({}, "", `/chat?conversation=${chat._id}`); dispatchEvent(new PopStateEvent("popstate")); } }, h("span", { className: "home-conversation-copy" }, h("b", null, chat.title || chat.participants?.filter((person) => String(person._id) !== String(user._id)).map((person) => person.name).join(", ")), h("small", null, chat.lastMessage?.body || "No messages yet")), h("span", { className: "home-unread" }, chat.unreadCount || ""))) : h("p", { className: "muted" }, "No conversations yet.")),
        h("section", { className: "card home-card home-notifications" }, h("div", { className: "between home-section-heading" }, h("div", null, h("div", { className: "eyebrow" }, "A little update"), h("h2", { className: "serif" }, "Notifications")), h("span", { className: "home-notice-count" }, h(Bell, { size: 17 }), data.unread, " unread")), data.notificationError ? h("p", { className: "home-section-error", role: "alert" }, data.notificationError) : data.notifications.length ? data.notifications.map((notice) => h("button", { key: notice.id, className: "home-notice-row", onClick: () => openNotification(notice) }, h("span", null, h("b", null, notice.title), h("small", null, notice.body)), !notice.readAt && h("i", { className: "home-notice-dot", "aria-label": "Unread" }))) : h("p", { className: "muted" }, "You are all caught up."))),
      h("section", { className: "card home-card home-add-people", id: "home-add-people" }, h("div", { className: "between home-section-heading" }, h("div", null, h("div", { className: "eyebrow" }, "Grow your circle"), h("h2", { className: "serif" }, "Add people"), h("p", { className: "muted" }, "Search by name and send a friend request. They’ll appear in your feeling and message lists after they accept.")), h(UserPlus, { size: 20 })), h(FriendDiscovery, { toast, compact: true, onFriendsChange: (friends) => { setData((old) => ({ ...old, friends })); setRecipient((old) => old || friends[0]?._id || ""); } })),
      h("div", { className: "home-recent-grid" }, h("section", { className: "card home-card home-recent-activity" }, h("div", { className: "between home-section-heading" }, h("div", null, h("div", { className: "eyebrow" }, "Your side of the story"), h("h2", { className: "serif" }, "Recent sent feelings")), h(Activity, { size: 19 })), activityRows(recentSent, false)), h("section", { className: "card home-card home-recent-activity" }, h("div", { className: "between home-section-heading" }, h("div", null, h("div", { className: "eyebrow" }, "Coming your way"), h("h2", { className: "serif" }, "Recent received feelings")), h(Activity, { size: 19 })), activityRows(recentReceived, true)))), moodModal)
}
export default Dashboard;
