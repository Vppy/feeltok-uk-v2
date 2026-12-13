import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, BookmarkCheck, Check, Heart, ImagePlus, MoreHorizontal, Plus, RotateCw, Search, Send, Trash2, UserRound, X } from "lucide-react";
import { acknowledgeActivity, apiErrorMessage, assetUrl, createChat, deleteActivity, getActivitiesResult, getChatsResult, getFriendsResult, getProfileResult, getUserProfileResult, sendFeeling, toggleActivitySaved, updateActivity, uploadAttachment } from "../lib/api.js";
import { connectFeelSocket } from "../lib/socket.js";
import Avatar from "./avatar.jsx";
import FriendDiscovery from "./friend-discovery.jsx";

const h = React.createElement;
const emotions = ["Love", "Gratitude", "Apology", "Appreciation", "Mindfulness", "Thank You"];
const colors = { Love: "#A2646A", Gratitude: "#D6B294", Apology: "#F3C4C6", Appreciation: "#C9868D", Mindfulness: "#B89A7A", "Thank You": "#E6A4A8" };
const activityDeleted = (item) => Boolean(item?.isDeleted || item?.deletedAt);

function SocialTimeline({ toast }) {
  const params = new URLSearchParams(location.search);
  const activityTarget = params.get("activityId");
  const didScrollToActivity = useRef(false);
  const loadRef = useRef(null);
  const [items, setItems] = useState([]), [friends, setFriends] = useState([]), [friendsError, setFriendsError] = useState(""), [me, setMe] = useState(""), [error, setError] = useState(""), [loading, setLoading] = useState(true), [cursor, setCursor] = useState(""), [more, setMore] = useState(false);
  const [direction, setDirection] = useState(""), [emotion, setEmotion] = useState(emotions.includes(params.get("emotion")) ? params.get("emotion") : ""), [friend, setFriend] = useState(""), [search, setSearch] = useState(""), [from, setFrom] = useState(""), [to, setTo] = useState(""), [savedOnly, setSavedOnly] = useState(false);
  const [compose, setCompose] = useState(false), [selectedEmotion, setSelectedEmotion] = useState("Love"), [recipient, setRecipient] = useState(""), [audience, setAudience] = useState("individual"), [selectedRecipients, setSelectedRecipients] = useState([]), [friendSearch, setFriendSearch] = useState(""), [message, setMessage] = useState(""), [attachmentFile, setAttachmentFile] = useState(null), [preview, setPreview] = useState(""), [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [editing, setEditing] = useState(""), [editText, setEditText] = useState(""), [menuOpen, setMenuOpen] = useState(""), [deleteTarget, setDeleteTarget] = useState(null), [profilePreview, setProfilePreview] = useState(null), [profileLoading, setProfileLoading] = useState(false);
  const sendInFlight = useRef(false); const loadRequest = useRef(0); const sendClientIds = useRef(new Map());

  useEffect(() => { if (!attachmentFile) { setPreview(""); return; } const url = URL.createObjectURL(attachmentFile); setPreview(url); return () => URL.revokeObjectURL(url); }, [attachmentFile]);

  const load = useCallback(async (append = false) => {
    const requestId = ++loadRequest.current;
    setLoading(true); setError("");
    const query = { limit: 20, direction, emotion, userId: friend, search, from: from || undefined, to: to || undefined, saved: savedOnly ? "true" : undefined, ...(append && cursor ? { cursor } : {}) };
    Object.keys(query).forEach((key) => query[key] === "" && delete query[key]);
    const result = await getActivitiesResult(query);
    if (requestId !== loadRequest.current) return;
    setLoading(false);
    if (result.error) { setError(apiErrorMessage(result)); return; }
    const rows = result.data?.items || [];
    setItems((old) => append ? [...old, ...rows.filter((item) => !old.some((existing) => String(existing.id) === String(item.id)))] : rows);
    setCursor(result.data?.nextCursor || ""); setMore(Boolean(result.data?.nextCursor));
  }, [direction, emotion, friend, search, from, to, cursor, savedOnly]);

  useEffect(() => { loadRef.current = load; }, [load]);
  useEffect(() => { load(false); }, [direction, emotion, friend, search, from, to, savedOnly]);
  useEffect(() => { if (loading || !activityTarget || didScrollToActivity.current || !items.some((item) => String(item.id) === String(activityTarget))) return; didScrollToActivity.current = true; requestAnimationFrame(() => document.getElementById(`timeline-activity-${activityTarget}`)?.scrollIntoView({ behavior: "smooth", block: "center" })); }, [loading, items, activityTarget]);
  const refreshFriends = useCallback(async () => {
    const result = await getFriendsResult();
    if (result.error) return setFriendsError(apiErrorMessage(result));
    const rows = result.data?.friends || [];
    setFriendsError(""); setFriends(rows);
    setRecipient((old) => rows.some((friendItem) => String(friendItem._id) === String(old)) ? old : rows[0]?._id || "");
    setFriend((old) => rows.some((friendItem) => String(friendItem._id) === String(old)) ? old : "");
    setSelectedRecipients((old) => old.filter((id) => rows.some((friendItem) => String(friendItem._id) === String(id))));
  }, []);
  useEffect(() => {
    refreshFriends();
    getProfileResult().then((result) => !result.error && setMe(String(result.data?.user?._id || result.data?.user?.id || "")));
  }, [refreshFriends]);
  useEffect(() => {
    const socket = connectFeelSocket();
    if (!socket) return undefined;
    const onNew = () => loadRef.current?.(false);
    const onUpdated = (item) => setItems((old) => old.map((row) => String(row.id) === String(item?.id) ? item : row));
    const onDeleted = (event) => setItems((old) => old.filter((row) => String(row.id) !== String(event?.id || event?.activityId)));
    const onSaved = (event) => setItems((old) => old.map((row) => String(row.id) === String(event?.id || event?.activityId) ? { ...row, isSaved: Boolean(event.isSaved) } : row));
    const onNotification = (event) => { if (["activity", "acknowledgement", "reaction"].includes(event?.notification?.kind)) loadRef.current?.(false); };
    const onFriendship = () => { refreshFriends(); loadRef.current?.(false); };
    socket.on("activity:new", onNew); socket.on("activity:updated", onUpdated); socket.on("activity:deleted", onDeleted); socket.on("activity:saved", onSaved); socket.on("notification:new", onNotification); socket.on("friendship:updated", onFriendship);
    return () => { socket.off("activity:new", onNew); socket.off("activity:updated", onUpdated); socket.off("activity:deleted", onDeleted); socket.off("activity:saved", onSaved); socket.off("notification:new", onNotification); socket.off("friendship:updated", onFriendship); socket.disconnect(); };
  }, [refreshFriends]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (event) => { if (!event.target.closest?.(".timeline-card-menu")) setMenuOpen(""); };
    document.addEventListener("mousedown", close); return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const profileId = (person) => person?.id || person?._id;
  const openProfile = async (userId) => {
    const id = String(userId || "");
    if (!id || id === String(me) || profileLoading) return;
    setProfileLoading(true);
    const result = await getUserProfileResult(id);
    setProfileLoading(false);
    if (result.error) return toast?.(apiErrorMessage(result));
    setProfilePreview(result.data?.user || null);
  };
  const openConversation = async () => {
    const userId = String(profilePreview?.id || profilePreview?._id || "");
    if (!userId || busy) return;
    setBusy(true);
    const chatsResult = await getChatsResult();
    if (chatsResult.error) { setBusy(false); return toast?.(apiErrorMessage(chatsResult)); }
    let chat = (chatsResult.data?.chats || []).find((item) => !item.group && (item.participants || []).some((person) => String(person._id || person.id || person) === userId));
    if (!chat) {
      const created = await createChat({ participantIds: [userId] });
      if (created.error) { setBusy(false); return toast?.(apiErrorMessage(created)); }
      chat = created.data?.chat;
    }
    setBusy(false);
    if (!chat?._id) return toast?.("The conversation could not be opened. Please try again.");
    history.pushState({}, "", `/chat?conversation=${chat._id}`);
    dispatchEvent(new PopStateEvent("popstate"));
    scrollTo(0, 0);
  };
  const send = async (event) => {
    event.preventDefault();
    const eligible = new Set(friends.map((person) => String(person._id)));
    const requested = audience === "all" ? friends.map((person) => person._id) : audience === "selected" ? selectedRecipients : recipient ? [recipient] : [];
    const recipientIds = [...new Set(requested.map(String))].filter((id) => eligible.has(id));
    if (!recipientIds.length) return toast?.("Choose at least one friend to receive this feeling.");
    if (sendInFlight.current) return;
    sendInFlight.current = true;
    setBusy(true);
    let attachment;
    if (attachmentFile) { setUploading(true); const upload = await uploadAttachment(attachmentFile, "activity"); setUploading(false); if (upload.error) { setBusy(false); sendInFlight.current = false; return toast?.(apiErrorMessage(upload)); } attachment = { kind: "image", url: upload.data.url }; }
    const clientKeys = recipientIds.map((recipientId) => `${recipientId}|${selectedEmotion}|${message.trim()}|${attachmentFile ? `${attachmentFile.name}:${attachmentFile.size}:${attachmentFile.lastModified}` : ""}`);
    const results = await Promise.all(recipientIds.map((recipientId, index) => {
      const key = clientKeys[index];
      const clientId = sendClientIds.current.get(key) || crypto.randomUUID();
      sendClientIds.current.set(key, clientId);
      return sendFeeling({ recipientId, clientId, emotion: selectedEmotion, message: message.trim() || (attachment ? "Shared an image." : ""), ...(attachment ? { attachment } : {}) });
    }));
    setBusy(false);
    const failed = results.filter((result) => result.error);
    if (failed.length) { results.forEach((result, index) => { if (!result.error) sendClientIds.current.delete(clientKeys[index]); }); if (failed.length < results.length) { setAudience("selected"); setSelectedRecipients(recipientIds.filter((_, index) => results[index].error)); } toast?.(failed.length === results.length ? apiErrorMessage(failed[0]) : `Sent to ${results.length - failed.length} friend${results.length - failed.length === 1 ? "" : "s"}; selected the remaining recipients so you can retry safely.`); load(false); sendInFlight.current = false; return; }
    clientKeys.forEach((key) => sendClientIds.current.delete(key)); setMessage(""); setAttachmentFile(null); setCompose(false); setAudience("individual"); setSelectedRecipients([]); setFriendSearch(""); toast?.("Your feeling was shared."); load(false); sendInFlight.current = false;
  };
  const ack = async (item) => { if (activityDeleted(item)) return; const result = await acknowledgeActivity(item.id); if (result.error) return toast?.(apiErrorMessage(result)); setItems((old) => old.map((row) => row.id === item.id ? { ...row, acknowledgedAt: result.data.acknowledgedAt } : row)); setMenuOpen(""); };
  const reply = (item) => { if (activityDeleted(item)) return; setRecipient(String(item.sender?.id || "")); setAudience("individual"); setSelectedEmotion(item.emotion); setMessage(""); setAttachmentFile(null); setCompose(true); setMenuOpen(""); };
  const save = async () => {
    const editingItem = items.find((item) => String(item.id) === String(editing));
    if (!editingItem || activityDeleted(editingItem)) { setEditing(""); return; }
    const text = editText.trim();
    if (!text) return toast?.("Write a message before saving.");
    setBusy(true); const result = await updateActivity(editing, { message: text }); setBusy(false);
    if (result.error) return toast?.(apiErrorMessage(result));
    setItems((old) => old.map((item) => String(item.id) === String(editing) ? result.data : item)); setEditing(""); setEditText(""); toast?.("Feeling updated.");
  };
  const remove = (item) => { if (activityDeleted(item)) return; setMenuOpen(""); setDeleteTarget(item); };
  const confirmRemove = async () => {
    if (!deleteTarget || activityDeleted(deleteTarget)) return;
    setBusy(true); const result = await deleteActivity(deleteTarget.id); setBusy(false);
    if (result.error) return toast?.(apiErrorMessage(result));
    setItems((old) => old.filter((item) => String(item.id) !== String(deleteTarget.id))); setDeleteTarget(null); toast?.("Feeling deleted.");
  };
  const toggleSaved = async (item) => { if (activityDeleted(item)) return; const result = await toggleActivitySaved(item.id); if (result.error) return toast?.(apiErrorMessage(result)); setItems((old) => savedOnly && !result.data.isSaved ? old.filter((x) => x.id !== item.id) : old.map((x) => x.id === item.id ? { ...x, isSaved: result.data.isSaved } : x)); setMenuOpen(""); };
  const filterSelect = (value, change, options, label) => h("select", { className: "input", "aria-label": label || options[0][1], value, onChange: (e) => change(e.target.value) }, options.map(([v, text]) => h("option", { key: v, value: v }, text)));
  const canSendToAudience = audience === "all" ? friends.length > 0 : audience === "selected" ? selectedRecipients.length > 0 : Boolean(recipient && friends.some((person) => String(person._id) === String(recipient)));
  const visibleFriends = useMemo(() => friends.filter((person) => person.name.toLowerCase().includes(friendSearch.trim().toLowerCase())), [friends, friendSearch]);
  const toggleRecipient = (id) => setSelectedRecipients((old) => old.includes(String(id)) ? old.filter((value) => value !== String(id)) : [...new Set([...old, String(id)])]);
  const selectAllFriends = () => setSelectedRecipients([...new Set(friends.map((person) => String(person._id)))]);
  const clearSelection = () => setSelectedRecipients([]);
  const profileButton = (person, className = "avatar timeline-avatar") => h("button", { type: "button", className: "timeline-profile-link", onClick: () => openProfile(profileId(person)), "aria-label": `View ${person?.name || "profile"} profile` }, h(Avatar, { className, name: person?.name || "Member", src: person?.avatarUrl }));
  const profileName = (person) => h("button", { type: "button", className: "timeline-name-link", onClick: () => openProfile(profileId(person)) }, person?.name || "Member");
  const menuProfileIcon = (person) => h(Avatar, { className: "avatar timeline-menu-avatar", name: person?.name || "Member", src: person?.avatarUrl });

  const cards = items.map((item) => {
    const deleted = activityDeleted(item);
    const own = String(item.sender?.id) === String(me), received = String(item.recipient?.id) === String(me), canEdit = !deleted && own && Date.now() - new Date(item.createdAt).getTime() <= 15 * 60 * 1000;
    const acknowledgedBeforeEdit = item.acknowledgedAt && item.editedAt && new Date(item.editedAt).getTime() > new Date(item.acknowledgedAt).getTime();
    const menuItems = deleted ? [] : own ? [
      canEdit && h("button", { type: "button", role: "menuitem", key: "edit", onClick: () => { setEditing(item.id); setEditText(item.message); setMenuOpen(""); } }, h(UserRound, { size: 14 }), "Edit feeling"),
      h("button", { type: "button", role: "menuitem", key: "profile", onClick: () => openProfile(profileId(item.recipient)) }, menuProfileIcon(item.recipient), "View recipient profile"),
      h("button", { type: "button", role: "menuitem", key: "save", onClick: () => toggleSaved(item) }, item.isSaved ? h(BookmarkCheck, { size: 14 }) : h(Bookmark, { size: 14 }), item.isSaved ? "Unsave feeling" : "Save feeling"),
      h("button", { type: "button", role: "menuitem", key: "delete", className: "danger", onClick: () => remove(item) }, h(Trash2, { size: 14 }), "Delete feeling")
    ].filter(Boolean) : received ? [
      h("button", { type: "button", role: "menuitem", key: "profile", onClick: () => openProfile(profileId(item.sender)) }, menuProfileIcon(item.sender), "View sender profile"),
      h("button", { type: "button", role: "menuitem", key: "ack", disabled: Boolean(item.acknowledgedAt), onClick: () => ack(item) }, h(Check, { size: 14 }), item.acknowledgedAt ? (acknowledgedBeforeEdit ? "Acknowledged before edit" : "Acknowledged") : "Acknowledge feeling"),
      h("button", { type: "button", role: "menuitem", key: "reply", onClick: () => reply(item) }, h(Send, { size: 14 }), "Reciprocate feeling"),
      h("button", { type: "button", role: "menuitem", key: "save", onClick: () => toggleSaved(item) }, item.isSaved ? h(BookmarkCheck, { size: 14 }) : h(Bookmark, { size: 14 }), item.isSaved ? "Unsave feeling" : "Save feeling")
    ] : [];
    return h("article", { className: "timeline-card card", key: item.id, id: `timeline-activity-${item.id}` },
      h("div", { className: "timeline-card-head" }, h("div", { className: "timeline-author" }, profileButton(item.sender), h("div", null, h("div", { className: "timeline-people" }, profileName(item.sender), h("span", { className: "timeline-arrow", "aria-hidden": "true" }, " → "), profileName(item.recipient)), h("div", { className: "timeline-meta" }, h("span", { className: "timeline-emotion", style: { color: "#753D44", background: `${colors[item.emotion] || "#B8AEB0"}20` } }, deleted ? "Deleted feeling" : item.emotion), h("time", { className: "muted", dateTime: item.createdAt }, new Date(item.createdAt).toLocaleString()), !deleted && item.editedAt && h("small", { className: "timeline-edited-indicator" }, "Edited"))))),
      !deleted && h("div", { className: "timeline-card-menu post-menu-wrap", "data-activity-menu": item.id }, h("button", { type: "button", className: "icon-btn timeline-menu-trigger", onClick: (event) => { event.stopPropagation(); setMenuOpen(menuOpen === item.id ? "" : item.id); }, "aria-label": "Activity actions", "aria-haspopup": "menu", "aria-expanded": menuOpen === item.id }, h(MoreHorizontal, { size: 18 })), menuOpen === item.id && h("div", { className: "post-menu timeline-activity-menu", role: "menu" }, menuItems)),
      typeof item.message === "string" && item.message.trim() && h("p", null, item.message),
      !deleted && item.attachment?.url && h("img", { src: assetUrl(item.attachment.url), alt: "Feeling attachment", className: "activity-attachment" }),
      h("div", { className: "between timeline-actions" }, deleted ? h("small", { className: "muted" }, "This feeling is no longer available.") : h("small", { className: "muted" }, item.acknowledgedAt ? (acknowledgedBeforeEdit ? "Acknowledged before edit" : "Acknowledged") : received ? "For you" : "Awaiting acknowledgement"), !deleted && h("span", { className: "timeline-save-status" }, item.isSaved ? h(BookmarkCheck, { size: 14 }) : null)));
  });

  const friendSelector = h("div", { className: "timeline-friend-selector", role: "group", "aria-label": "Choose selected friends" },
    h("label", { className: "timeline-friend-search" }, h(Search, { size: 20, "aria-hidden": true }), h("input", { className: "input", value: friendSearch, onChange: (event) => setFriendSearch(event.target.value), placeholder: "Search friends...", "aria-label": "Search friends" })),
    h("div", { className: "timeline-friend-selector-head" }, h("strong", { "aria-live": "polite" }, `${selectedRecipients.length} friend${selectedRecipients.length === 1 ? "" : "s"} selected`), h("div", { className: "timeline-friend-selector-actions" }, h("button", { type: "button", className: "text-link", onClick: selectAllFriends }, "Select all"), h("button", { type: "button", className: "text-link", onClick: clearSelection }, "Clear selection"))),
    selectedRecipients.length > 0 && h("div", { className: "timeline-selected-chips", "aria-label": "Selected friends" }, selectedRecipients.map((id) => { const person = friends.find((friendItem) => String(friendItem._id) === String(id)); return person && h("span", { className: "timeline-friend-chip", key: id }, h(Avatar, { className: "avatar", name: person.name, src: person.avatarUrl }), h("span", null, person.name), h("button", { type: "button", onClick: () => toggleRecipient(id), "aria-label": `Remove ${person.name}` }, h(X, { size: 13 }))); })),
    h("div", { className: "timeline-friend-options" }, visibleFriends.length ? visibleFriends.map((person) => { const selected = selectedRecipients.includes(String(person._id)); return h("label", { className: `timeline-friend-option${selected ? " selected" : ""}`, key: person._id }, h("span", { className: "timeline-friend-option-main" }, h(Avatar, { className: "avatar", name: person.name, src: person.avatarUrl }), h("span", null, person.name)), h("input", { type: "checkbox", checked: selected, onChange: () => toggleRecipient(person._id) })); }) : h("small", { className: "muted" }, "No eligible friends match your search.")),
    h("div", { className: "timeline-friend-divider", "aria-hidden": true })
  );

  const composer = h("form", { className: "timeline-compose neu-raised", onSubmit: send },
    h("h2", { className: "serif" }, "Share something real."),
    h("div", { className: "emotion-select", role: "group", "aria-label": "Choose a feeling" }, emotions.map((name) => h("button", { type: "button", key: name, className: selectedEmotion === name ? "selected" : "", style: { color: "#753D44" }, "aria-pressed": selectedEmotion === name, onClick: () => setSelectedEmotion(name) }, name))),
    h("label", { className: "field" }, h("span", null, "Who should receive it?"), h("select", { className: "input", value: audience, onChange: (event) => { setAudience(event.target.value); if (event.target.value !== "selected") setFriendSearch(""); } }, h("option", { value: "individual" }, "One friend"), h("option", { value: "selected" }, "Selected friends"), h("option", { value: "all" }, "All friends"))),
    friends.length ? audience === "individual" ? filterSelect(recipient, setRecipient, [["", "Choose a friend"], ...friends.map((friendItem) => [friendItem._id, friendItem.name])], "Choose a friend") : audience === "selected" ? friendSelector : h("p", { className: "muted" }, `This sends one private feeling to each of your ${friends.length} friends. Privacy settings apply to every recipient.`) : h(React.Fragment, null, friendsError && h("p", { className: "friend-discovery-error", role: "alert" }, friendsError), h(FriendDiscovery, { toast, compact: true, onFriendsChange: (rows) => { setFriendsError(""); setFriends(rows); setRecipient((old) => old || rows[0]?._id || ""); } })),
    h("textarea", { className: "input timeline-message", required: !attachmentFile, maxLength: 1200, value: message, onChange: (e) => setMessage(e.target.value), placeholder: "Write a little something…" }),
    h("div", { className: "timeline-compose-tools" }, h("label", { className: "timeline-upload" }, h(ImagePlus, { size: 16 }), " Add an image", h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", onChange: (e) => setAttachmentFile(e.target.files?.[0] || null) })), attachmentFile && h("button", { type: "button", className: "timeline-remove-image", onClick: () => setAttachmentFile(null) }, h(X, { size: 14 }), " Remove")),
    preview && h("img", { className: "timeline-preview", src: preview, alt: "Selected image preview" }), uploading && h("div", { className: "timeline-uploading", role: "status" }, "Uploading image…"),
    h("button", { className: "btn btn-primary", disabled: busy || !canSendToAudience || (!message.trim() && !attachmentFile) }, h(Send, { size: 15 }), busy ? "Sending…" : "Send feeling"));

  const filters = h("div", { className: "timeline-filters card" }, filterSelect(direction, setDirection, [["", "All activity"], ["sent", "Sent"], ["received", "Received"]]), filterSelect(emotion, setEmotion, [["", "All feelings"], ...emotions.map((name) => [name, name])]), filterSelect(friend, setFriend, [["", "All friends"], ...friends.map((friendItem) => [friendItem._id, friendItem.name])]), h("input", { className: "input", type: "search", placeholder: "Search feelings", value: search, onChange: (e) => setSearch(e.target.value), "aria-label": "Search feelings" }), h("label", null, "From ", h("input", { type: "date", value: from, onChange: (e) => setFrom(e.target.value) })), h("label", null, "To ", h("input", { type: "date", value: to, onChange: (e) => setTo(e.target.value) })), h("button", { className: "icon-btn", type: "button", onClick: () => load(false), "aria-label": "Refresh timeline" }, h(RotateCw, { size: 15 })), h("button", { className: "timeline-clear-filters", type: "button", onClick: () => { setDirection(""); setEmotion(""); setFriend(""); setSearch(""); setFrom(""); setTo(""); setSavedOnly(false); } }, "Clear filters"));
  const editItem = items.find((item) => String(item.id) === String(editing));
  const editDialog = editItem && h("div", { className: "timeline-modal-backdrop", onMouseDown: (event) => event.target === event.currentTarget && setEditing("") }, h("section", { className: "timeline-modal neu-raised", role: "dialog", "aria-modal": "true", "aria-labelledby": "timeline-edit-title" }, h("div", { className: "between" }, h("div", null, h("span", { className: "eyebrow orange" }, "Refine the feeling"), h("h2", { id: "timeline-edit-title", className: "serif" }, "Edit feeling")), h("button", { type: "button", className: "icon-btn", onClick: () => setEditing(""), "aria-label": "Close edit feeling" }, h(X, { size: 17 }))), h("p", { className: "muted" }, "Your emotion, recipient and original creation time will stay unchanged."), h("textarea", { className: "input", maxLength: 1200, value: editText, onChange: (event) => setEditText(event.target.value), autoFocus: true }), h("div", { className: "timeline-modal-actions" }, h("button", { type: "button", className: "btn btn-soft", onClick: () => setEditing("") }, "Cancel"), h("button", { type: "button", className: "btn btn-primary", disabled: busy || !editText.trim(), onClick: save }, "Save changes"))));
  const deleteDialog = deleteTarget && h("div", { className: "timeline-modal-backdrop", onMouseDown: (event) => event.target === event.currentTarget && setDeleteTarget(null) }, h("section", { className: "timeline-modal neu-raised", role: "dialog", "aria-modal": "true", "aria-labelledby": "timeline-delete-title" }, h("div", { className: "between" }, h("div", null, h("span", { className: "eyebrow orange" }, "A careful choice"), h("h2", { id: "timeline-delete-title", className: "serif" }, "Delete this feeling?")), h("button", { type: "button", className: "icon-btn", onClick: () => setDeleteTarget(null), "aria-label": "Close delete feeling" }, h(X, { size: 17 }))), h("p", null, "This feeling will be removed from your timeline and from the recipient’s timeline. This cannot be undone."), h("div", { className: "timeline-modal-actions" }, h("button", { type: "button", className: "btn btn-soft", onClick: () => setDeleteTarget(null) }, "Keep feeling"), h("button", { type: "button", className: "btn btn-danger", disabled: busy, onClick: confirmRemove }, h(Trash2, { size: 14 }), "Delete feeling"))));
  const friendshipLabel = { friends: "Friends", pending: "Friend request pending", "not-friends": "Not friends" }[profilePreview?.friendshipStatus] || "FeelTok connection";
  const profilePanel = profilePreview && h("aside", { className: "timeline-profile-preview fs-section-card neu-raised", role: "dialog", "aria-modal": "false", "aria-label": `Profile for ${profilePreview.name}` },
    h("div", { className: "timeline-profile-preview-head" }, h("span", { className: "eyebrow orange" }, "Profile preview"), h("button", { type: "button", className: "icon-btn", onClick: () => setProfilePreview(null), "aria-label": "Close profile preview" }, h(X, { size: 18 }))),
    h("div", { className: "public-profile-cover" , style: profilePreview.coverUrl ? { backgroundImage: `url(${assetUrl(profilePreview.coverUrl)})` } : undefined }),
    h("div", { className: "public-profile-identity timeline-profile-identity" }, h(Avatar, { className: "fs-avatar public-profile-avatar", name: profilePreview.name, src: profilePreview.avatarUrl, large: true }), h("div", null, h("span", { className: "eyebrow orange" }, "FeelTok connection"), h("h2", { className: "serif" }, profilePreview.name), profilePreview.story && h("p", { className: "muted" }, profilePreview.story), h("span", { className: "timeline-profile-friendship" }, friendshipLabel))),
    h("div", { className: "timeline-profile-meta" }, profilePreview.favoriteEmotion && h("span", null, "Favourite emotion · ", profilePreview.favoriteEmotion), profilePreview.createdAt && h("span", null, "Member since · ", new Date(profilePreview.createdAt).toLocaleDateString())),
    h("div", { className: "timeline-profile-actions" }, h("button", { type: "button", className: "btn btn-primary", onClick: openConversation, disabled: busy }, h(Send, { size: 16 }), busy ? "Opening…" : "Message"))
  );
  const content = loading && !items.length ? h("div", { className: "timeline-list timeline-skeleton-list", role: "status", "aria-label": "Loading timeline" }, [1, 2, 3].map((key) => h("article", { key, className: "timeline-card timeline-skeleton" }, h("i", { className: "skeleton-avatar" }), h("div", { className: "skeleton-lines" }, h("i"), h("i"), h("i"))))) : cards.length ? h("div", { className: "timeline-list" }, cards, more && h("button", { className: "btn btn-soft", disabled: loading, onClick: () => load(true) }, loading ? "Loading…" : "Load more")) : !loading && h("section", { className: "card timeline-state timeline-empty-state" }, h(Heart, { size: 24, "aria-hidden": true }), h("h2", { className: "serif" }, "No feelings here yet"), h("p", null, error || "Try changing the filters, or send someone a feeling to start a new moment."), h("div", { className: "row" }, h("button", { className: "btn btn-soft", onClick: () => { setDirection(""); setEmotion(""); setFriend(""); setSearch(""); setFrom(""); setTo(""); setSavedOnly(false); } }, "Clear filters"), h("button", { className: "btn btn-primary", onClick: () => setCompose(true) }, h(Plus, { size: 15 }), " Share a feeling")));
  return h("div", { className: `timeline-with-profile${profilePreview ? " profile-open" : ""}` }, h("div", { className: "social-timeline timeline-page" }, h("header", { className: "page-head timeline-page-head" }, h("div", null, h("div", { className: "eyebrow orange" }, "A record of reaching out"), h("h1", { className: "page-title serif" }, "Your timeline"), h("span", { className: "muted" }, "Little moments that made a difference.")), h("button", { className: "btn btn-primary", onClick: () => setCompose(!compose) }, h(Plus, { size: 16 }), compose ? " Close composer" : " Share a feeling")), error && h("div", { className: "card timeline-error", role: "alert" }, error, h("button", { onClick: () => load(false) }, h(RotateCw, { size: 14 }), " Retry")), compose && composer, h("div", { className: "timeline-filter-layout" }, h("label", { className: "timeline-saved-filter timeline-saved-filter-outside" }, h("input", { type: "checkbox", checked: savedOnly, onChange: (e) => setSavedOnly(e.target.checked) }), " Saved only"), filters), h("div", { className: "timeline-results-heading" }, h("span", { className: "eyebrow" }, direction ? `${direction} feelings` : "Your activity"), h("span", { className: "muted" }, loading ? "Updating…" : `${items.length}${more ? "+" : ""} shown`)), content, editDialog, deleteDialog), profilePanel);
}

export default SocialTimeline;
