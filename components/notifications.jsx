import React, { useEffect, useMemo, useRef, useState } from "react";
import { apiErrorMessage, apiRequest, bulkNotifications, clearNotifications, getNotifications, getNotificationsResult, getProfileResult, getUnreadCount, muteNotifications, restoreNotification, unmuteNotifications, updateNotification } from "../lib/api.ts";
import Avatar from "./avatar.jsx";
import { connectFeelSocket } from "../lib/socket.ts";
import {
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Clock,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Search,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
  Wind,
  X
} from "lucide-react";

const h = React.createElement;

const FILTERS = [
  ["all", "All"],
  ["unread", "Unread"],
  ["feelings", "Feelings"],
  ["messages", "Messages"],
  ["requests", "Friend Requests"],
  ["reactions", "Reactions"]
];

const MUTE_OPTIONS = [
  ["30m", "30 minutes"],
  ["1h", "1 hour"],
  ["8h", "8 hours"],
  ["24h", "24 hours"],
  ["until-enabled", "Until manually enabled"]
];

function go(path) {
  history.pushState({}, "", path);
  dispatchEvent(new Event("popstate"));
  scrollTo(0, 0);
}

function normalize(item) {
  const kind = item.kind === "activity" ? "feelings" : item.kind === "message" ? "messages" : item.kind === "invite" ? "requests" : item.kind === "acknowledgement" || item.kind === "reaction" ? "reactions" : "system";
  const icon = kind === "feelings" ? Heart : kind === "messages" ? MessageCircle : kind === "requests" ? UserPlus : kind === "reactions" ? Sparkles : Wind;
  const created = new Date(item.createdAt);
  const today = new Date();
  const group = created.toDateString() === today.toDateString() ? "Today" : created.getTime() > today.getTime() - 48 * 60 * 60 * 1000 ? "Yesterday" : "Earlier";
  const friendRequest = item.friendRequest || { status: "unavailable", canRespond: false };
  return { ...item, id: String(item.id), kind, title: item.title || "Notification", sender: item.actor?.name || "FeelTok", unread: !item.readAt, time: created.toLocaleString(), group, route: kind === "messages" ? "/chat" : kind === "requests" ? "/invite" : "/timeline", icon, tone: kind === "feelings" ? "love" : kind === "messages" ? "gratitude" : kind === "reactions" ? "appreciation" : "thanks", friendRequest, request: Boolean(friendRequest.canRespond), senderAvailable: Boolean(item.actor) };
}

function useNotificationSummary() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    const load = () => Promise.all([getNotifications({ limit: 4 }), getUnreadCount()]).then(([data, count]) => { setItems((data?.items || []).map(normalize)); if (count !== null) setUnread(count); });
    load();
    const sync = (event) => { if (event.detail?.count !== undefined) setUnread(event.detail.count); else load(); };
    const socket = connectFeelSocket();
    socket?.on("notification:new", load);
    socket?.on("notification:deleted", load);
    socket?.on("notification:updated", load);
    socket?.on("notifications:changed", load);
    window.addEventListener("feeltok-notifications-unread", sync);
    window.addEventListener("feeltok-notifications-refresh", sync);
    return () => { socket?.off("notification:new", load); socket?.off("notification:deleted", load); socket?.off("notification:updated", load); socket?.off("notifications:changed", load); socket?.disconnect(); window.removeEventListener("feeltok-notifications-unread", sync); window.removeEventListener("feeltok-notifications-refresh", sync); };
  }, []);
  return { items, unread };
}

function mutePreference(user) {
  const preferences = user?.notificationPreferences || {};
  if (!preferences.muteLabel) return null;
  if (preferences.muteLabel !== "forever" && (!preferences.muteUntil || new Date(preferences.muteUntil) <= new Date())) return null;
  const value = preferences.muteLabel === "today" ? "24h" : preferences.muteLabel === "forever" ? "until-enabled" : preferences.muteLabel;
  const label = MUTE_OPTIONS.find(([option]) => option === value)?.[1] || "Muted";
  return { value, label };
}

function useMutePreference() {
  const [mute, setMute] = useState(null);
  useEffect(() => {
    getProfileResult().then((result) => { if (!result.error) setMute(mutePreference(result.data?.user)); });
    const sync = (event) => setMute(event.detail?.mute || null);
    window.addEventListener("feeltok-notification-mute-change", sync);
    return () => window.removeEventListener("feeltok-notification-mute-change", sync);
  }, []);
  const updateMute = async (next) => {
    const result = next ? await muteNotifications(next.value === "until-enabled" ? "forever" : next.value) : await unmuteNotifications();
    if (result.error) return false;
    setMute(next);
    window.dispatchEvent(new CustomEvent("feeltok-notification-mute-change", { detail: { mute: next } }));
  };
  return [mute, updateMute];
}

function Dialog({ title, onClose, children, danger = false, eyebrow = "A small next step" }) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    dialogRef.current?.focus();
    const onKeyDown = (event) => event.key === "Escape" && onCloseRef.current();
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus?.();
    };
  }, []);
  return h("div", { className: "fs-modal-backdrop", onMouseDown: (event) => event.target === event.currentTarget && onClose() }, h("section", { className: "fs-modal neu-raised " + (danger ? "fs-modal-danger" : ""), role: "dialog", "aria-modal": "true", "aria-labelledby": "notification-dialog-title", tabIndex: -1, ref: dialogRef }, h("div", { className: "fs-modal-head" }, h("div", null, h("span", { className: "eyebrow orange" }, eyebrow), h("h2", { id: "notification-dialog-title", className: "serif" }, title)), h("button", { className: "icon-btn", type: "button", "aria-label": "Close dialog", onClick: onClose }, h(X, { size: 18 }))), children));
}

function MuteDialog({ mute, onClose, onChange }) {
  return h(Dialog, { title: mute ? "Notifications are muted" : "Mute notifications", onClose, eyebrow: "A little quiet time" }, h("p", { className: "muted" }, mute ? "The selected mute preference is active." : "Choose how long notifications should be quiet."), h("div", { className: "fs-mute-options" }, MUTE_OPTIONS.map(([value, label]) => h("button", { className: "fs-mute-option " + (mute?.value === value ? "active" : ""), type: "button", key: value, onClick: () => onChange({ value, label }) }, h(Clock, { size: 15 }), h("span", null, label), mute?.value === value && h(Check, { size: 15 })))), mute && h("button", { className: "text-link fs-unmute-link", type: "button", onClick: () => onChange(null) }, h(Bell, { size: 14 }), " Unmute notifications"));
}

function NotificationGlyph({ item }) {
  const Icon = item.icon || Bell;
  return h("span", { className: "fs-notification-glyph fs-tone-" + item.tone, "aria-hidden": "true" }, h(Icon, { size: 16 }));
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { items, unread } = useNotificationSummary();
  const [mute] = useMutePreference();
  const previewRows = items.slice(0, 4).map((item) => h("button", { className: "notify-preview " + (item.unread ? "unread" : ""), type: "button", key: item.id, onClick: async () => { const result = await updateNotification(item.id, "read"); if (!result.error) window.dispatchEvent(new CustomEvent("feeltok-notifications-refresh")); setOpen(false); go(item.route); } }, h(Avatar, { name: item.sender, src: item.actor?.avatarUrl, className: "notify-avatar" }), h("span", null, h("b", null, item.title), h("small", null, item.time)), item.unread && h("i", null)));
  const dropdown = open && h(React.Fragment, null, h("button", { className: "dropdown-dismiss", type: "button", "aria-label": "Close notifications", onClick: () => setOpen(false) }), h("section", { className: "notify-dropdown glass", "aria-label": "Notifications" }, h("div", { className: "fs-dropdown-label" }, h("strong", null, "Notifications")), mute && h("div", { className: "fs-dropdown-note" }, h(Clock, { size: 12 }), " Muted for ", mute.label), !mute && h("div", { className: "fs-dropdown-note" }, "Your latest account notifications appear here."), previewRows, !previewRows.length && h("div", { className: "fs-dropdown-note" }, "All quiet here."), h("button", { className: "notify-view", type: "button", onClick: () => { setOpen(false); go("/notifications"); } }, "Open notification centre", h(ChevronRight, { size: 15 }))));
  return h("div", { className: "notify-anchor" }, h("button", { className: "icon-btn notify-bell " + (unread ? "has-unread" : ""), type: "button", "aria-label": "Notifications, " + unread + " unread", "aria-expanded": open, onClick: () => setOpen((value) => !value) }, h(Bell, { size: 18 }), unread > 0 && h("i", null, unread)), dropdown);
}

function EmptyNotifications({ onClearFilter, search }) {
  return h("div", { className: "fs-empty-card neu-raised" }, h("span", { className: "fs-empty-icon" }, h(Bell, { size: 22 })), h("div", null, h("h2", { className: "serif" }, search ? "No matching moments." : "All quiet here."), h("p", { className: "muted" }, search ? "Try a different sender or phrase." : "New moments will appear here."), onClearFilter && h("button", { className: "text-link", type: "button", onClick: onClearFilter }, "Show all notifications")));
}

function kindLabel(kind) {
  return kind === "feelings" ? "Feeling" : kind === "messages" ? "Message" : kind === "requests" ? "Friend request" : "Reaction";
}

function friendRequestLabel(status) {
  return status === "pending-outgoing" ? "Pending" : status === "accepted" ? "Accepted" : status === "declined" ? "Declined" : status === "superseded" || status === "removed" ? "No longer available" : "Friend request";
}

function NotificationCard({ item, selected, selectionMode, onSelect, onUpdate, onDelete, onOpen, onSender, onRequest }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [requestState, setRequestState] = useState("");
  const [requestPending, setRequestPending] = useState(false);
  const Icon = item.icon || Bell;
  const senderAvatar = h(Avatar, { name: item.sender, src: item.actor?.avatarUrl, className: "fs-notification-avatar" });
  const sender = item.senderAvailable === false ? h("span", { className: "fs-notification-avatar", "aria-hidden": "true" }, senderAvatar) : h("button", { className: "fs-notification-avatar fs-sender-button", type: "button", onClick: onSender, "aria-label": "Open " + item.sender + " profile" }, senderAvatar);
  const titleNode = item.senderAvailable === false ? h("strong", null, item.title) : h("span", { className: "fs-notification-title-copy" }, h("button", { className: "fs-notification-sender-name", type: "button", onClick: onSender }, item.sender), h("span", null, item.title.replace(item.sender, "")));
  const menu = menuOpen && h("div", { className: "fs-action-menu" }, h("button", { type: "button", onClick: () => { onUpdate({ ...item, unread: !item.unread }); setMenuOpen(false); } }, item.unread ? h(Check, { size: 14 }) : h(Bell, { size: 14 }), item.unread ? "Mark as read" : "Mark as unread"), h("button", { type: "button", onClick: () => { onDelete([item.id]); setMenuOpen(false); } }, h(Trash2, { size: 14 }), "Delete"));
  const actions = h("div", { className: "fs-notification-menu" }, h("button", { className: "icon-btn", type: "button", "aria-label": "More notification actions", "aria-expanded": menuOpen, onClick: () => setMenuOpen((value) => !value) }, h(MoreHorizontal, { size: 17 })), menu);
  const main = h("div", { className: "fs-notification-main" }, selectionMode && h("input", { className: "fs-notification-check", type: "checkbox", checked: selected, onChange: () => onSelect(item.id), "aria-label": "Select " + item.title }), sender, h(NotificationGlyph, { item }), h("div", { className: "fs-notification-copy" }, h("div", { className: "fs-notification-title" }, titleNode, item.unread && h("span", { className: "fs-unread-dot", title: "Unread" })), h("p", null, item.body), h("small", null, item.time, " · ", kindLabel(item.kind))), actions);
  const handleRequest = async (action) => {
    if (requestPending) return;
    setRequestPending(true);
    try {
      const ok = await onRequest(item.id, action);
      setRequestState(ok ? action === "accept" ? "Accepted" : "Declined" : action === "accept" ? "Could not accept" : "Could not decline");
    } finally {
      setRequestPending(false);
    }
  };
  const requestStatus = item.kind === "requests" && !item.request ? h("span", { className: "fs-local-note" }, friendRequestLabel(item.friendRequest?.status)) : null;
  const requestActions = item.request && h("div", { className: "fs-request-actions" }, requestState ? h("span", { className: "fs-local-note" }, requestState) : h(React.Fragment, null, h("button", { className: "btn btn-primary", type: "button", disabled: requestPending, onClick: () => handleRequest("accept") }, "Accept"), h("button", { className: "btn btn-soft", type: "button", disabled: requestPending, onClick: () => handleRequest("decline") }, "Decline")));
  return h("article", { className: "fs-notification-card neu-raised " + (item.unread ? "is-unread" : "") + (selected ? " is-selected" : "") }, main, requestStatus, requestActions, h("button", { className: "fs-open-activity", type: "button", onClick: () => onOpen(item.route) }, h(Icon, { size: 14 }), "Open activity", h(ChevronRight, { size: 14 })));
}

function Notifications() {
  const [items, setItems] = useState([]);
  const [mute, updateMute] = useMutePreference();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteIds, setDeleteIds] = useState(null);
  const [clearAllPending, setClearAllPending] = useState(false);
  const [muteOpen, setMuteOpen] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [endOfList, setEndOfList] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [toast, setToast] = useState(null);
  const [undoBatch, setUndoBatch] = useState([]);

  useEffect(() => {
    const load = () => getNotificationsResult({ limit: 20 }).then((result) => { if (result.error) { setError(apiErrorMessage(result)); setLoading(false); return; } const data = result.data || {}; setItems((data.items || []).map(normalize)); setNextCursor(data.nextCursor); setEndOfList(!data.nextCursor); setLoading(false); }).catch(() => { setError("Unable to connect to the server."); setLoading(false); });
    load();
    const socket = connectFeelSocket();
    socket?.on("notification:new", load);
    socket?.on("notification:deleted", load);
    socket?.on("notification:updated", load);
    socket?.on("notifications:changed", load);
    return () => { socket?.off("notification:new", load); socket?.off("notification:deleted", load); socket?.off("notification:updated", load); socket?.off("notifications:changed", load); socket?.disconnect(); };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => { setToast(null); setUndoBatch([]); }, 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const filtered = useMemo(() => items.filter((item) => {
    const matchesFilter = filter === "all" || (filter === "unread" ? item.unread : item.kind === filter);
    const search = query.trim().toLowerCase();
    return matchesFilter && (!search || (item.sender + " " + item.title + " " + item.body).toLowerCase().includes(search));
  }), [items, filter, query]);
  const grouped = ["Today", "Yesterday", "Earlier"].map((group) => ({ group, items: filtered.filter((item) => item.group === group) })).filter((entry) => entry.items.length);
  const visibleIds = filtered.map((item) => item.id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
  const notice = (message) => setToast({ message });
  const markAll = async () => { const result = await apiRequest("/notifications/read-all", { method: "PATCH" }); if (result.error) return notice(result.error.message); setItems((current) => current.map((item) => ({ ...item, unread: false }))); setSelectedIds([]); window.dispatchEvent(new CustomEvent("feeltok-notifications-unread", { detail: { count: 0 } })); notice("All notifications marked as read."); };
  const updateItem = async (next) => { const result = await updateNotification(next.id, next.unread ? "unread" : "read"); if (result.error) return notice(result.error.message); setItems((current) => current.map((entry) => entry.id === next.id ? next : entry)); window.dispatchEvent(new CustomEvent("feeltok-notifications-refresh")); };
  const deleteSelected = async (ids) => {
    const removed = items.filter((item) => ids.includes(item.id));
    if (!removed.length) return;
    const result = clearAllPending ? await clearNotifications() : await bulkNotifications(ids, "delete");
    if (result.error) return notice(result.error.message);
    setUndoBatch(removed);
    setItems(items.filter((item) => !ids.includes(item.id)));
    setSelectedIds([]);
    setSelectionMode(false);
    setDeleteIds(null);
    setClearAllPending(false);
    window.dispatchEvent(new CustomEvent("feeltok-notifications-refresh"));
    setToast({ message: removed.length === 1 ? "Notification deleted." : removed.length + " notifications deleted.", undo: true });
  };
  const restore = async () => { const restored = []; for (const item of undoBatch) { const result = await restoreNotification(item.id); if (!result.error) restored.push(item); } if (!restored.length) return notice("Notification could not be restored."); setItems((current) => [...current, ...restored]); setUndoBatch([]); window.dispatchEvent(new CustomEvent("feeltok-notifications-refresh")); setToast({ message: "Notification restored." }); };
  const toggleSelect = (id) => setSelectedIds((ids) => ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]);
  const selectAll = () => setSelectedIds(allVisibleSelected ? [] : visibleIds);
  const bulkMark = async (unread) => { const result = await bulkNotifications(selectedIds, unread ? "unread" : "read"); if (result.error) return notice(result.error.message); setItems((current) => current.map((item) => selectedIds.includes(item.id) ? { ...item, unread } : item)); setSelectedIds([]); setSelectionMode(false); window.dispatchEvent(new CustomEvent("feeltok-notifications-refresh")); notice(unread ? "Selected notifications marked unread." : "Selected notifications marked read."); };
  const retry = () => { setError(""); setLoading(true); getNotificationsResult({ limit: 20 }).then((result) => { if (result.error) { setError(apiErrorMessage(result)); setLoading(false); return; } const data = result.data || {}; setItems((data.items || []).map(normalize)); setNextCursor(data.nextCursor || null); setEndOfList(!data.nextCursor); setLoading(false); }).catch(() => { setError("Unable to connect to the server."); setLoading(false); }); };
  const loadMore = () => { if (!nextCursor) return setEndOfList(true); setLoadingMore(true); getNotificationsResult({ limit: 20, cursor: nextCursor }).then((result) => { if (result.error) { setLoadingMore(false); return notice(apiErrorMessage(result)); } const data = result.data || {}; setItems((current) => [...current, ...(data.items || []).map(normalize)]); setNextCursor(data.nextCursor || null); setEndOfList(!data.nextCursor); setLoadingMore(false); }).catch(() => { setLoadingMore(false); notice("Unable to connect to the server."); }); };
  const onRequest = async (id, action) => {
    const result = await apiRequest("/notifications/" + encodeURIComponent(id) + "/request", { method: "POST", body: { action } });
    if (result.error) return false;
    const friendRequest = result.data?.friendRequest;
    setItems((current) => current.map((item) => item.id === id ? { ...item, unread: false, ...(friendRequest ? { friendRequest, request: Boolean(friendRequest.canRespond) } : {}) } : item));
    window.dispatchEvent(new CustomEvent("feeltok-notifications-refresh"));
    window.dispatchEvent(new CustomEvent("feeltok-notifications-unread", { detail: { count: items.filter((item) => item.unread && item.id !== id).length } }));
    return true;
  };
  const groupedContent = grouped.map(({ group, items: groupItems }) => h("section", { key: group }, h("div", { className: "fs-group-label" }, group), groupItems.map((item) => h(NotificationCard, { key: item.id, item, selected: selectedIds.includes(item.id), selectionMode, onSelect: toggleSelect, onUpdate: updateItem, onDelete: (ids) => { setClearAllPending(false); setDeleteIds(ids); }, onOpen: go, onSender: () => go("/profile"), onRequest }))));
  const heading = h("div", { className: "fs-page-heading section-heading" }, h("div", null, h("span", { className: "eyebrow orange" }, "Your little corner"), h("h1", { className: "serif" }, "Notifications"), h("p", { className: "muted" }, "A calm place for the moments that find you.")), h("div", { className: "fs-heading-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: () => setSelectionMode((value) => !value) }, selectionMode ? h(X, { size: 16 }) : h(CheckCheck, { size: 16 }), selectionMode ? " Exit selection" : " Select"), h("button", { className: "btn btn-soft", type: "button", onClick: () => setMuteOpen(true) }, h(Clock, { size: 16 }), mute ? " Muted" : " Mute"), h("button", { className: "btn btn-soft", type: "button", onClick: markAll }, h(CheckCheck, { size: 16 }), " Mark all as read"), h("button", { className: "btn btn-plain fs-danger-outline", type: "button", onClick: () => { setClearAllPending(true); setDeleteIds(items.map((item) => item.id)); }, disabled: items.length === 0 }, h(Trash2, { size: 15 }), " Clear all")));
  const tools = h("div", { className: "fs-notification-tools" }, h("div", { className: "fs-search-wrap" }, h(Search, { size: 16 }), h("input", { className: "input", value: query, onChange: (event) => setQuery(event.target.value), placeholder: "Search sender or notification", "aria-label": "Search sender or notification" })), h("span", { className: "fs-preview-note" }, query ? filtered.length + " matching notifications" : "Search works alongside the filters below."));
  const filters = h("div", { className: "fs-filter-bar" }, FILTERS.map(([value, label]) => h("button", { className: "fs-filter-pill " + (filter === value ? "active" : ""), type: "button", key: value, onClick: () => setFilter(value) }, label)), h("span", { className: "fs-unread-summary" }, items.filter((item) => item.unread).length, " unread"));
  const toolbar = selectionMode && h("div", { className: "fs-selection-toolbar", role: "toolbar", "aria-label": "Notification selection actions" }, h("label", { className: "fs-select-all" }, h("input", { type: "checkbox", checked: allVisibleSelected, onChange: selectAll, disabled: !visibleIds.length }), " Select all visible"), h("strong", null, selectedIds.length, " selected"), h("button", { className: "btn btn-soft", type: "button", disabled: !selectedIds.length, onClick: () => bulkMark(false) }, h(Check, { size: 14 }), " Read"), h("button", { className: "btn btn-soft", type: "button", disabled: !selectedIds.length, onClick: () => bulkMark(true) }, h(Bell, { size: 14 }), " Unread"), h("button", { className: "btn btn-plain fs-danger-outline", type: "button", disabled: !selectedIds.length, onClick: () => { setClearAllPending(false); setDeleteIds(selectedIds); } }, h(Trash2, { size: 14 }), " Delete"), h("button", { className: "text-link", type: "button", onClick: () => setSelectedIds([]) }, "Deselect all"));
  const content = loading ? h("div", { className: "fs-notification-list" }, [0, 1, 2, 3].map((key) => h("div", { className: "fs-notification-skeleton neu-raised", key }))) : error ? h("div", { className: "fs-empty-card neu-raised" }, h("span", { className: "fs-empty-icon" }, h(X, { size: 22 })), h("div", null, h("h2", { className: "serif" }, "Notifications could not load."), h("p", { className: "muted" }, error), h("button", { className: "btn btn-soft", type: "button", onClick: retry }, "Try again"))) : grouped.length === 0 ? h(EmptyNotifications, { search: !!query, onClearFilter: filter === "all" && !query ? null : () => { setFilter("all"); setQuery(""); } }) : h("div", { className: "fs-notification-list" }, groupedContent);
  const loadMoreArea = !loading && !error && h("div", { className: "fs-load-more" }, endOfList ? h("span", { className: "fs-preview-note" }, "You have reached the end of the notification list.") : h("button", { className: "btn btn-soft", type: "button", onClick: loadMore, disabled: loadingMore }, loadingMore ? "Checking for more…" : "Load more notifications"));
  const deleteDialog = deleteIds && h(Dialog, { title: clearAllPending ? "Clear notifications?" : "Delete selected notifications?", danger: true, onClose: () => { setDeleteIds(null); setClearAllPending(false); } }, h("p", null, "Deleted notifications can be restored briefly using Undo."), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: () => { setDeleteIds(null); setClearAllPending(false); } }, "Keep notifications"), h("button", { className: "btn btn-danger", type: "button", onClick: () => deleteSelected(deleteIds) }, h(Trash2, { size: 15 }), " Delete")));
  const muteDialog = muteOpen && h(MuteDialog, { mute, onClose: () => setMuteOpen(false), onChange: async (next) => { const ok = await updateMute(next); if (ok === false) return notice("Notification mute could not be saved."); setMuteOpen(false); notice(next ? "Notifications muted for " + next.label + "." : "Notifications unmuted."); } });
  const toastNode = toast && h("div", { className: "fs-page-notice", role: "status" }, h("span", null, toast.message), toast.undo && h("button", { className: "fs-toast-action", type: "button", onClick: restore }, "Undo"));
  return h("div", { className: "feature-page fs-page notifications-page" }, heading, tools, filters, toolbar, content, loadMoreArea, h("p", { className: "fs-footnote" }, h(Shield, { size: 14 }), " Notification data is private to your account and loaded with authenticated requests."), deleteDialog, muteDialog, toastNode);
}

export { NotificationBell };
export default Notifications;
