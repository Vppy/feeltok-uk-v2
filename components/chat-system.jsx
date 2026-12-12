import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Archive, ArrowLeft, Ban, Check, CheckCheck, Clock3, Forward, ImagePlus, Info, LogOut, MessageCircle, MoreHorizontal, Pencil, Pin, Plus, Reply, RotateCw, Search, Send, Smile, Trash2, UserMinus, UserPlus, UserRound, Users, VolumeX, X } from "lucide-react";
import { apiErrorMessage, assetUrl, blockUser, createChat, deleteChatMessage, forwardChatMessage, getChatMessages, getChatsResult, getFriendsResult, getProfileResult, getUserProfileResult, leaveChat, markChatRead, pinChatMessage, reactToChatMessage, removeFriend, sendChatMessage, sendFriendRequest, unblockUser, unpinChatMessage, updateChatMessage, updateChatSettings, uploadAttachment } from "../lib/api.js";
import { connectFeelSocket } from "../lib/socket.js";
import Avatar from "./avatar.jsx";
import FriendDiscovery from "./friend-discovery.jsx";
const h = React.createElement;
const fmt = (value) => value ? new Date(value).toLocaleString() : "";
const withReadReceipt = (item, userId) => {
  if (!item || !userId) return item;
  const readBy = item.readBy || [];
  if (readBy.some((entry) => String(entry.user?._id || entry.user?.id || entry.user) === String(userId))) return item;
  return { ...item, readBy: [...readBy, { user: userId, readAt: new Date().toISOString() }] };
};
const formatLastSeen = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const dateKey = (item) => `${item.getFullYear()}-${item.getMonth()}-${item.getDate()}`;
  const time = date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: false });
  if (dateKey(date) === dateKey(now)) return `Last seen today at ${time}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dateKey(date) === dateKey(yesterday)) return `Last seen yesterday at ${time}`;
  const day = date.toLocaleDateString(undefined, { day: "numeric", month: "long" });
  return `Last seen on ${day} at ${time}`;
};
const reactionEmojis = ["\u{1F600}","\u{1F606}","\u{1F605}","\u{1F602}","\u{1F923}","\u{1F60A}","\u{1F642}","\u{1F607}","\u{1F610}","\u{1F618}","\u{1F61A}","\u{1F60B}","\u{1F609}","\u{1F61D}","\u{1F61B}","\u{1F911}","\u{1F917}","\u{1F60E}","\u{1F614}","\u{1F61F}","\u{1F641}","\u{2639}\u{FE0F}","\u{1F61E}","\u{1F623}","\u{1F616}","\u{1F629}","\u{1F62B}","\u{1F62E}","\u{1F626}","\u{1F627}","\u{1F62F}","\u{1F632}","\u{1F635}","\u{1F633}","\u{1F631}","\u{1F628}","\u{1F62A}","\u{1F634}","\u{1F644}","\u{1F914}","\u{1F928}","\u{1F62C}","\u{1F910}","\u{1F922}","\u{1F927}","\u{1F47F}","\u{1F4A9}","\u{1F47B}","\u{1F480}","\u{2620}\u{FE0F}","\u{1F47D}","\u{1F47E}","\u{1F916}","\u{1F383}","\u{1F640}","\u{1F63F}","\u{1F63E}","\u{1F64C}","\u{1F44F}","\u{1F64F}","\u{1F91D}","\u{1F44D}","\u{270C}\u{FE0F}","\u{1F918}","\u{1F44C}","\u{1F449}","\u{1F448}","\u{261D}\u{FE0F}","\u{1F447}","\u{1F44B}","\u{1F595}","\u{270D}\u{FE0F}","\u{1F4F1}","\u{1F485}","\u{1F48D}","\u{1F484}","\u{1F48B}","\u{1F444}","\u{1F445}","\u{2764}\u{FE0F}","\u{1F9E1}","\u{1F49B}","\u{1F49A}","\u{1F499}","\u{1F49C}","\u{1F90E}","\u{1F5A4}","\u{1F90D}","\u{1F494}","\u{1F495}","\u{1F49E}","\u{1F493}","\u{1F497}","\u{1F496}","\u{1F498}","\u{1F49D}"];
const legacyReactionEmojis = { Love: "\u{2764}\u{FE0F}", Gratitude: "\u{1F64F}", Apology: "\u{1F614}", Appreciation: "\u{1F44F}", Mindfulness: "\u{1F60C}", "Thank You": "\u{1F91F}" };
const reactionEmoji = (reaction) => reaction?.emoji || legacyReactionEmojis[reaction?.emotion] || "\u{2764}\u{FE0F}";
const reactionUserId = (reaction) => String(reaction?.user?._id || reaction?.user?.id || reaction?.user || "");
const reactionUserDetails = (reaction, chat, user) => {
  const id = reactionUserId(reaction);
  const participant = chat?.participants?.find((person) => String(person?._id) === id);
  return { id, name: reaction?.user?.name || participant?.name || (id === String(user?._id) ? "You" : "Participant"), avatarUrl: reaction?.user?.avatarUrl || participant?.avatarUrl || "" };
};
const sortChats = (list) => [...list].sort((a, b) => Number(Boolean(b.mySettings?.pinned)) - Number(Boolean(a.mySettings?.pinned)) || new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
const mergeMessageUpdate = (rows, item) => rows.map((row) => {
  if (String(row.id) !== String(item.id) || (row.deletedAt && !item.deletedAt)) return row;
  return item;
});
function ChatSystem({ toast }) {
  const [chats, setChats] = useState([]), [messages, setMessages] = useState([]), [friends, setFriends] = useState([]), [me, setMe] = useState(null);
  const [conversationCursor, setConversationCursor] = useState(""), [conversationLoadingMore, setConversationLoadingMore] = useState(false), [conversationReload, setConversationReload] = useState(0);
  const [olderCursor, setOlderCursor] = useState(""), [olderLoading, setOlderLoading] = useState(false), [reactionPicker, setReactionPicker] = useState(""), [reactionPopup, setReactionPopup] = useState(null), [reactionRemoving, setReactionRemoving] = useState("");
  const [pinnedMessages, setPinnedMessages] = useState([]), [showPinnedMessages, setShowPinnedMessages] = useState(false), [highlightedMessageId, setHighlightedMessageId] = useState(""), [pinningMessageId, setPinningMessageId] = useState("");
  const [selected, setSelected] = useState(new URLSearchParams(location.search).get("conversation") || ""), [loading, setLoading] = useState(true), [error, setError] = useState(""), [text, setText] = useState(""), [attachmentFile, setAttachmentFile] = useState(null), [attachmentPreview, setAttachmentPreview] = useState(""), [uploading, setUploading] = useState(false), [search, setSearch] = useState(""), [messageSearch, setMessageSearch] = useState(""), [searchResults, setSearchResults] = useState(null), [searchLoading, setSearchLoading] = useState(false), [searchError, setSearchError] = useState(""), [typing, setTyping] = useState(false), [connected, setConnected] = useState(false), [presence, setPresence] = useState({}), [replyTarget, setReplyTarget] = useState(null), [editingMessage, setEditingMessage] = useState(null), [editDraft, setEditDraft] = useState(""), [forwarding, setForwarding] = useState(null), [conversationFilter, setConversationFilter] = useState("all"), [viewingArchived, setViewingArchived] = useState(false), [showGroupInfo, setShowGroupInfo] = useState(false), [creatingChat, setCreatingChat] = useState(false), [mediaOnly, setMediaOnly] = useState(false), [busy, setBusy] = useState(false), [newChat, setNewChat] = useState(false), [newGroup, setNewGroup] = useState(false), [newFriends, setNewFriends] = useState([]), [newTitle, setNewTitle] = useState(""), [menuOpen, setMenuOpen] = useState(false), [menuTargetId, setMenuTargetId] = useState(""), [menuPosition, setMenuPosition] = useState(null), [showMuteOptions, setShowMuteOptions] = useState(false), [showConversationSearch, setShowConversationSearch] = useState(false), [profilePreview, setProfilePreview] = useState(null), [profileLoading, setProfileLoading] = useState(false);
  const socketRef = useRef(null), selectedRef = useRef(selected), endRef = useRef(null), messageListRef = useRef(null), chatListRef = useRef(null), conversationMenuRef = useRef(null), menuTriggerRef = useRef(null), conversationSearchRef = useRef(null), reactionPopupRef = useRef(null), seenMessages = useRef(new Set()), incomingMessages = useRef(new Map()), sendClientId = useRef(null), forwardClientIds = useRef(new Map()), localTypingTimer = useRef(null), remoteTypingTimer = useRef(null), preserveScroll = useRef(false), highlightTimer = useRef(null);
  useEffect(() => { if (!attachmentFile) { setAttachmentPreview(""); return; } const url = URL.createObjectURL(attachmentFile); setAttachmentPreview(url); return () => URL.revokeObjectURL(url); }, [attachmentFile]);
  const loadChats = useCallback(async (preferredId = "") => { const [cr, fr, pr] = await Promise.all([getChatsResult({ limit: 20 }), getFriendsResult(), getProfileResult()]); if (cr.error) { setError(apiErrorMessage(cr)); setLoading(false); return; } const list = sortChats(cr.data?.chats || []); setChats(list); setConversationCursor(cr.data?.nextCursor || ""); setFriends(fr.data?.friends || []); setMe(pr.data?.user || null); setSelected((old) => { const candidate = preferredId || old; return candidate && list.some((x) => String(x._id) === String(candidate)) ? candidate : list[0]?._id || ""; }); setLoading(false); return list; }, []);
  const refreshChats = useCallback(async () => { const cr = await getChatsResult({ limit: 20 }); if (!cr.error && cr.data?.chats) { setChats(sortChats(cr.data.chats)); setConversationCursor(cr.data.nextCursor || ""); } }, []);
  const loadMoreConversations = async () => { if (!conversationCursor || conversationLoadingMore) return; setConversationLoadingMore(true); const result = await getChatsResult({ limit: 20, cursor: conversationCursor }); setConversationLoadingMore(false); if (result.error) return toast?.(apiErrorMessage(result)); setChats((old) => sortChats([...old, ...(result.data?.chats || [])])); setConversationCursor(result.data?.nextCursor || ""); };
  useEffect(() => { loadChats(); }, [loadChats]); useEffect(() => { selectedRef.current = selected; }, [selected]);
  useEffect(() => { setMenuOpen(false); setMenuTargetId(""); setMenuPosition(null); setShowMuteOptions(false); setShowConversationSearch(false); setMediaOnly(false); setProfilePreview(null); setPinnedMessages([]); setShowPinnedMessages(false); setHighlightedMessageId(""); setReactionPopup(null); setReactionRemoving(""); sendClientId.current = null; clearTimeout(highlightTimer.current); }, [selected]);
  useEffect(() => { sendClientId.current = null; }, [replyTarget?.id]);
  useEffect(() => { if (!menuOpen) return undefined; const closeOnOutside = (event) => { if (!conversationMenuRef.current?.contains(event.target) && !menuTriggerRef.current?.contains(event.target)) setMenuOpen(false); }; const closeOnEscape = (event) => { if (event.key === "Escape") setMenuOpen(false); }; const closeOnLayoutChange = () => setMenuOpen(false); const list = chatListRef.current; document.addEventListener("mousedown", closeOnOutside); document.addEventListener("keydown", closeOnEscape); list?.addEventListener("scroll", closeOnLayoutChange, true); window.addEventListener("resize", closeOnLayoutChange); return () => { document.removeEventListener("mousedown", closeOnOutside); document.removeEventListener("keydown", closeOnEscape); list?.removeEventListener("scroll", closeOnLayoutChange, true); window.removeEventListener("resize", closeOnLayoutChange); }; }, [menuOpen]);
  useEffect(() => { if (!menuOpen) { menuTriggerRef.current = null; setMenuTargetId(""); setMenuPosition(null); setShowMuteOptions(false); } }, [menuOpen]);
  useEffect(() => {
    if (!reactionPopup) return undefined;
    const closeOnOutside = (event) => { if (!reactionPopupRef.current?.contains(event.target)) setReactionPopup(null); };
    const closeOnEscape = (event) => { if (event.key === "Escape") setReactionPopup(null); };
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.removeEventListener("mousedown", closeOnOutside); document.removeEventListener("keydown", closeOnEscape); };
  }, [reactionPopup]);
  const updateConversation = useCallback((item, unreadCount, lastMessageAt) => {
    if (!item?.chat) return;
    setChats((old) => sortChats(old.map((chat) => String(chat._id) === String(item.chat) ? {
      ...chat,
      lastMessage: item,
      lastMessageAt: lastMessageAt || item.createdAt,
      ...(unreadCount === undefined ? {} : { unreadCount })
    } : chat)));
  }, []);
  const receive = useCallback((item) => {
    if (String(item?.chat) !== String(selectedRef.current) || !item?.id || seenMessages.current.has(String(item.id))) return;
    seenMessages.current.add(String(item.id)); incomingMessages.current.set(String(item.id), item); setMessages((old) => [...old, item]);
    const incomingFromOther = String(item.sender?._id || item.sender?.id || item.sender) !== String(me?._id);
    const canMarkRead = incomingFromOther && document.visibilityState === "visible";
    setChats((old) => sortChats(old.map((chat) => String(chat._id) === String(item.chat) ? { ...chat, lastMessage: item, lastMessageAt: item.createdAt, unreadCount: canMarkRead ? 0 : incomingFromOther ? (chat.unreadCount || 0) + 1 : chat.unreadCount || 0 } : chat)));
    if (canMarkRead) markChatRead(item.chat, [item.id]).then((result) => { if (!result.error) setMessages((old) => old.map((row) => String(row.id) === String(item.id) ? withReadReceipt(row, me._id) : row)); });
  }, [me?._id, me?.privacy?.readReceipts]);
  useEffect(() => {
    const socket = connectFeelSocket();
    socketRef.current = socket;
    if (!socket) return;
    const onMessage = (item) => {
      receive(item);
      if (item?.chat && String(item.chat) !== String(selectedRef.current) && !item.forwardedFrom) refreshChats();
    };
    const onConversationUpdated = (event) => {
      const item = event?.lastMessage || event?.message;
      if (!item?.id) return;
      receive(item);
      const selectedConversation = String(item.chat) === String(selectedRef.current);
      const fromOther = String(item.sender?._id || item.sender?.id || item.sender) !== String(me?._id);
      const readImmediately = selectedConversation && fromOther && document.visibilityState === "visible";
      updateConversation(item, readImmediately ? 0 : event.unreadCount, event.lastMessageAt);
    };
    const onUpdated = (item) => {
      if (String(item.chat) !== String(selectedRef.current)) return;
      setMessages((old) => mergeMessageUpdate(old, item));
      setSearchResults((old) => old ? mergeMessageUpdate(old, item) : old);
    };
    const onTyping = (event) => {
      if (String(event.chatId) !== String(selectedRef.current) || String(event.userId) === String(me?._id)) return;
      setTyping(Boolean(event.typing));
      clearTimeout(remoteTypingTimer.current);
      if (event.typing) remoteTypingTimer.current = setTimeout(() => setTyping(false), 4000);
    };
    const onRead = (event) => {
      if (String(event.userId) === String(me?._id)) refreshChats();
      if (String(event.chat) !== String(selectedRef.current)) return;
      const ids = new Set((event.messageIds || []).map(String));
      setMessages((old) => old.map((item) => ids.has(String(item.id))
        ? { ...item, readBy: [...(item.readBy || []), { user: event.userId, readAt: new Date().toISOString() }] }
        : item));
    };
    const onNotification = (event) => {
      if (event?.notification?.kind === "message") refreshChats();
    };
    const onFriendship = () => {
      refreshChats();
      getFriendsResult().then((result) => {
        if (!result.error) setFriends(result.data?.friends || []);
      });
    };
    const onGroupUpdated = (event) => {
      if (event?.chatId) refreshChats();
    };
    const onGroupRemoved = (event) => {
      if (!event?.chatId) return;
      if (String(event.chatId) === String(selectedRef.current)) setShowGroupInfo(false);
      loadChats();
    };
    const onPresence = (event) => setPresence((old) => ({
      ...old,
      [String(event.userId)]: {
        online: Boolean(event.online),
        lastSeenAt: Object.prototype.hasOwnProperty.call(event, "lastSeenAt")
          ? event.lastSeenAt
          : old[String(event.userId)]?.lastSeenAt ?? null
      }
    }));
    const onPrivacyUpdated = (event) => {
      if (String(event.userId) !== String(me?._id)) return;
      setMe((old) => old ? { ...old, privacy: { ...old.privacy, ...(event.privacy || {}) } } : old);
      refreshChats();
      if (event.privacy?.readReceipts === false && selectedRef.current) {
        getChatMessages(selectedRef.current, { limit: 50 }).then((result) => {
          if (!result.error) {
            setMessages(result.data?.items || []);
            setPinnedMessages(result.data?.pinnedMessages || []);
          }
        });
      }
    };
    const onReceiptPrivacy = (event) => {
      if (String(event.userId) === String(me?._id)) return;
      refreshChats();
      if (selectedRef.current) {
        getChatMessages(selectedRef.current, { limit: 50 }).then((result) => {
          if (!result.error) {
            setMessages(result.data?.items || []);
            setPinnedMessages(result.data?.pinnedMessages || []);
          }
        });
      }
    };
    const onConnect = () => {
      setConnected(true);
      socket.emit("presence", { online: true });
      if (selectedRef.current) socket.emit("chat:join", selectedRef.current);
      refreshChats();
      setConversationReload((value) => value + 1);
    };
    const onDisconnect = () => setConnected(false);

    socket.on("message:new", onMessage);
    socket.on("conversation:updated", onConversationUpdated);
    socket.on("message:updated", onUpdated);
    socket.on("typing", onTyping);
    socket.on("message:read", onRead);
    socket.on("notification:new", onNotification);
    socket.on("friendship:updated", onFriendship);
    socket.on("chat:updated", onGroupUpdated);
    socket.on("chat:removed", onGroupRemoved);
    socket.on("presence", onPresence);
    socket.on("privacy:updated", onPrivacyUpdated);
    socket.on("read-receipts:privacy", onReceiptPrivacy);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    setConnected(socket.connected);
    if (socket.connected) socket.emit("presence", { online: true });

    return () => {
      clearTimeout(localTypingTimer.current);
      clearTimeout(remoteTypingTimer.current);
      socket.off("message:new", onMessage);
      socket.off("conversation:updated", onConversationUpdated);
      socket.off("message:updated", onUpdated);
      socket.off("typing", onTyping);
      socket.off("message:read", onRead);
      socket.off("notification:new", onNotification);
      socket.off("friendship:updated", onFriendship);
      socket.off("chat:updated", onGroupUpdated);
      socket.off("chat:removed", onGroupRemoved);
      socket.off("presence", onPresence);
      socket.off("privacy:updated", onPrivacyUpdated);
      socket.off("read-receipts:privacy", onReceiptPrivacy);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [loadChats, receive, refreshChats, updateConversation, me?._id, me?.privacy?.readReceipts]);
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return undefined;
    const onUpdated = (item) => {
      if (String(item.chat) !== String(selectedRef.current)) return;
      setMessages((old) => mergeMessageUpdate(old, item));
      setSearchResults((old) => old ? mergeMessageUpdate(old, item) : old);
      setPinnedMessages((old) => old.map((pin) => String(pin.message?.id) === String(item.id)
        ? { ...pin, message: item }
        : pin));
    };
    const onPinned = (event) => {
      if (String(event.chat) !== String(selectedRef.current)) return;
      const next = event.pinnedMessages || [];
      setPinnedMessages(next);
      const ids = new Set(next.map((pin) => String(pin.message?.id)));
      setMessages((old) => old.map((row) => ({
        ...row,
        pinned: ids.has(String(row.id)),
        pinnedAt: next.find((pin) => String(pin.message?.id) === String(row.id))?.pinnedAt || null
      })));
    };
    socket.on("message:updated", onUpdated);
    socket.on("message:pinned", onPinned);
    return () => {
      socket.off("message:updated", onUpdated);
      socket.off("message:pinned", onPinned);
    };
  }, [connected]);
  useEffect(() => { if (!selected) { setMessages([]); setPinnedMessages([]); setOlderCursor(""); return; } let live = true; setLoading(true); setError(""); setMessages([]); setPinnedMessages([]); setShowPinnedMessages(false); setOlderCursor(""); seenMessages.current = new Set(); incomingMessages.current = new Map(); const socket = socketRef.current; if (socket?.connected) socket.emit("chat:join", selected); getChatMessages(selected, { limit: 50 }).then(async (r) => { if (!live) return; if (r.error) { setError(apiErrorMessage(r)); setLoading(false); return; } const rows = r.data?.items || []; setPinnedMessages(r.data?.pinnedMessages || []); setOlderCursor(r.data?.nextCursor || ""); rows.forEach((item) => seenMessages.current.add(String(item.id))); const merged = [...new Map([...rows, ...incomingMessages.current.values()].map((item) => [String(item.id), item])).values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); setMessages(merged); setLoading(false); const unread = document.visibilityState === "visible" ? rows.filter((x) => String(x.sender?._id || x.sender?.id || x.sender) !== String(me?._id) && !(x.readBy || []).some((entry) => String(entry.user?._id || entry.user) === String(me?._id))).map((x) => x.id) : []; if (unread.length) { const readResult = await markChatRead(selected, unread); if (!readResult.error) setChats((old) => old.map((chat) => String(chat._id) === String(selected) ? { ...chat, unreadCount: 0 } : chat)); } }); return () => { live = false; if (socket?.connected) socket.emit("chat:leave", selected); }; }, [selected, me?._id, me?.privacy?.readReceipts, conversationReload]);
  useEffect(() => { if (!selected || !me?._id) return undefined; const markVisibleUnread = async () => { if (document.visibilityState !== "visible") return; const unread = messages.filter((item) => String(item.sender?._id || item.sender?.id || item.sender) !== String(me._id) && !(item.readBy || []).some((entry) => String(entry.user?._id || entry.user) === String(me._id))).map((item) => item.id); if (!unread.length) return; const result = await markChatRead(selected, unread); if (result.error) return; setMessages((old) => old.map((item) => unread.includes(item.id) ? withReadReceipt(item, me._id) : item)); setChats((old) => old.map((chat) => String(chat._id) === String(selected) ? { ...chat, unreadCount: 0 } : chat)); }; const onVisibilityChange = () => { if (document.visibilityState === "visible") markVisibleUnread(); }; document.addEventListener("visibilitychange", onVisibilityChange); return () => document.removeEventListener("visibilitychange", onVisibilityChange); }, [selected, messages, me?._id, me?.privacy?.readReceipts]);
  useEffect(() => { if (!selected || !messageSearch.trim()) { setSearchResults(null); setSearchError(""); setSearchLoading(false); return; } let live = true; setSearchLoading(true); setSearchError(""); const timer = setTimeout(() => getChatMessages(selected, { limit: 50, search: messageSearch.trim() }).then((r) => { if (!live) return; setSearchLoading(false); if (r.error) { setSearchError(apiErrorMessage(r)); return; } setSearchResults(r.data?.items || []); }), 250); return () => { live = false; clearTimeout(timer); }; }, [selected, messageSearch, conversationReload]);
  useEffect(() => {
    const deletedIds = new Set([...messages, ...(searchResults || [])].filter((item) => item.deletedAt).map((item) => String(item.id)));
    if (replyTarget && deletedIds.has(String(replyTarget.id))) setReplyTarget(null);
    if (editingMessage && deletedIds.has(String(editingMessage))) {
      setEditingMessage(null);
      setEditDraft("");
    }
  }, [messages, searchResults, replyTarget, editingMessage]);
  useEffect(() => {
    if (preserveScroll.current) { preserveScroll.current = false; return; }
    const list = messageListRef.current;
    if (!list) return;
    list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [messages.length]);
  const current = chats.find((x) => String(x._id) === String(selected)); const presenceFor = (person) => presence[String(person?._id)] || person?.presence || {}; const groupMembers = (chat) => chat?.participants?.filter((person) => String(person._id) !== String(me?._id)) || []; const name = (chat) => chat?.title || (chat?.group ? `Group: ${groupMembers(chat).map((person) => person.name).join(", ")}` : groupMembers(chat).map((person) => person.name).join(", ")) || "Conversation"; const otherPerson = current?.participants?.find((x) => String(x._id) !== String(me?._id)); const otherPresence = presenceFor(otherPerson); const otherOnline = Boolean(otherPresence.online);
  const menuTarget = chats.find((chat) => String(chat._id) === String(menuTargetId)); const menuOtherPerson = menuTarget?.participants?.find((person) => String(person._id) !== String(me?._id)); const menuRelationship = menuTarget?.relationship || {};
  const visible = useMemo(() => (messageSearch.trim() ? (searchResults || []) : messages).filter((item) => !mediaOnly || Boolean(item.attachment?.url)), [messages, messageSearch, searchResults, mediaOnly]);
  const relationship = current?.relationship || {};
  const interactionBlocked = Boolean(current && !current.group && (!relationship || relationship.status === "unavailable" || relationship.messagingAllowed === false || relationship.blockedByMe || relationship.blockedByThem));
  const computeMenuPosition = useCallback((triggerRect, menuRect) => {
    const gap = 8, edgePadding = 8, vw = window.innerWidth, vh = window.innerHeight;
    const width = menuRect?.width || Math.min(232, vw - edgePadding * 2);
    const height = menuRect?.height || Math.min(360, vh - edgePadding * 2);
    const fitsRight = triggerRect.right + gap + width <= vw - edgePadding;
    const fitsLeft = triggerRect.left - gap - width >= edgePadding;
    const opensLeft = !fitsRight && (fitsLeft || triggerRect.left > vw - triggerRect.right);
    const rawLeft = opensLeft ? triggerRect.left - gap - width : triggerRect.right + gap;
    const left = Math.max(edgePadding, Math.min(rawLeft, vw - width - edgePadding));
    const top = Math.max(edgePadding, Math.min(triggerRect.top, vh - height - edgePadding));
    return { top, left, transformOrigin: opensLeft ? "top right" : "top left" };
  }, []);
  useLayoutEffect(() => {
    if (!menuOpen || !menuTriggerRef.current || !conversationMenuRef.current) return;
    const next = computeMenuPosition(menuTriggerRef.current.getBoundingClientRect(), conversationMenuRef.current.getBoundingClientRect());
    setMenuPosition((prev) => prev && prev.top === next.top && prev.left === next.left && prev.transformOrigin === next.transformOrigin ? prev : next);
  }, [menuOpen, menuTargetId, showMuteOptions, computeMenuPosition]);
  const openConversationMenu = (event, chat) => {
    event.stopPropagation();
    const targetId = String(chat._id);
    if (menuOpen && String(menuTargetId) === targetId) { setMenuOpen(false); return; }
    const trigger = event.currentTarget;
    menuTriggerRef.current = trigger;
    setMenuTargetId(targetId);
    setMenuPosition(computeMenuPosition(trigger.getBoundingClientRect()));
    setShowMuteOptions(false);
    setMenuOpen(true);
  };
  const menuItem = (Icon, label, onClick, options = {}) => h("button", { type: "button", role: "menuitem", className: `conversation-menu-item ${options.danger ? "danger" : ""} ${options.active ? "active" : ""}`, onClick: (event) => { event.stopPropagation(); onClick(event); }, disabled: options.disabled, "aria-disabled": options.disabled || undefined }, h(Icon, { size: 15 }), h("span", null, label), options.active && h(Check, { size: 13, className: "conversation-menu-check" }));
  const updateConversationSetting = (key) => { setMenuOpen(false); setShowMuteOptions(false); saveChatSetting(key, undefined, {}, menuTarget); };
  const toggleMuteMenu = () => { if (menuTarget?.mySettings?.muted) { setMenuOpen(false); setShowMuteOptions(false); saveChatSetting("muted", false, {}, menuTarget); } else setShowMuteOptions((value) => !value); };
  const muteFor = (duration) => { setMenuOpen(false); setShowMuteOptions(false); saveChatSetting("muted", true, { muteDuration: duration }, menuTarget); };
  const loadOlder = async () => { if (!selected || !olderCursor || olderLoading) return; const list = messageListRef.current; const oldHeight = list?.scrollHeight || 0; const oldTop = list?.scrollTop || 0; setOlderLoading(true); const result = await getChatMessages(selected, { limit: 50, cursor: olderCursor }); setOlderLoading(false); if (result.error) { toast?.(apiErrorMessage(result)); return; } const rows = result.data?.items || []; if (!rows.length) { setOlderCursor(""); return; } rows.forEach((item) => seenMessages.current.add(String(item.id))); preserveScroll.current = true; setMessages((old) => [...rows.filter((item) => !old.some((existing) => String(existing.id) === String(item.id))), ...old]); setOlderCursor(result.data?.nextCursor || ""); requestAnimationFrame(() => { requestAnimationFrame(() => { if (list) list.scrollTop = oldTop + list.scrollHeight - oldHeight; }); }); };
  const send = async (event) => { event.preventDefault(); if (interactionBlocked || (!text.trim() && !attachmentFile) || !selected || busy) return; setBusy(true); clearTimeout(localTypingTimer.current); socketRef.current?.emit("typing", { chatId: selected, typing: false }); const draft = text.trim(); let attachment; if (attachmentFile) { setUploading(true); const upload = await uploadAttachment(attachmentFile, "message"); setUploading(false); if (upload.error) { setBusy(false); return toast?.(apiErrorMessage(upload)); } attachment = { kind: "image", url: upload.data.url }; } const r = await sendChatMessage(selected, { clientId: sendClientId.current || (sendClientId.current = crypto.randomUUID()), body: draft || "Shared an image.", ...(attachment ? { attachment } : {}), ...(replyTarget ? { replyTo: replyTarget.id } : {}) }); setBusy(false); if (r.error) return toast?.(apiErrorMessage(r)); sendClientId.current = null; setText(""); setAttachmentFile(null); setReplyTarget(null); receive(r.data); };
  const saveMessage = async (item) => { const result = await updateChatMessage(selected, item.id, editDraft); if (result.error) return toast?.(apiErrorMessage(result)); setMessages((old) => mergeMessageUpdate(old, result.data)); setSearchResults((old) => old ? mergeMessageUpdate(old, result.data) : old); setEditingMessage(null); };
  const removeMessage = async (item) => { if (!window.confirm("Delete this message for everyone in the conversation?")) return; const result = await deleteChatMessage(selected, item.id); if (result.error) return toast?.(apiErrorMessage(result)); setMessages((old) => mergeMessageUpdate(old, result.data)); setSearchResults((old) => old ? mergeMessageUpdate(old, result.data) : old); setPinnedMessages((old) => old.filter((pin) => String(pin.message?.id) !== String(item.id))); };
  const react = async (item, emoji) => { const result = await reactToChatMessage(selected, item.id, emoji); if (result.error) return toast?.(apiErrorMessage(result)); setMessages((old) => old.map((row) => row.id === item.id ? result.data : row)); };
  const removeReaction = async (item, emoji) => {
    const mine = (item?.reactions || []).find((reaction) => reactionEmoji(reaction) === emoji && reactionUserId(reaction) === String(me?._id));
    if (!mine || !selected || reactionRemoving === `${item.id}:${emoji}`) return;
    const actionKey = `${item.id}:${emoji}`;
    setReactionRemoving(actionKey);
    const result = await reactToChatMessage(selected, item.id, emoji);
    setReactionRemoving("");
    if (result.error) return toast?.(apiErrorMessage(result));
    setMessages((old) => old.map((row) => row.id === item.id ? result.data : row));
    setReactionPopup(null);
  };
  const forward = async (item, targetId) => { const key = `${selected}:${item.id}:${targetId}`; const clientId = forwardClientIds.current.get(key) || crypto.randomUUID(); forwardClientIds.current.set(key, clientId); const result = await forwardChatMessage(selected, item.id, targetId, clientId); if (result.error) return toast?.(apiErrorMessage(result)); forwardClientIds.current.delete(key); const forwarded = result.data?.message || result.data; if (forwarded?.id) { updateConversation(forwarded); if (String(forwarded.chat) === String(selectedRef.current)) receive(forwarded); } setForwarding(null); toast?.("Message forwarded."); };
  const applyPinnedMessages = (next = []) => { setPinnedMessages(next); const pinsById = new Map(next.map((pin) => [String(pin.message?.id), pin])); setMessages((old) => old.map((row) => ({ ...row, pinned: pinsById.has(String(row.id)), pinnedAt: pinsById.get(String(row.id))?.pinnedAt || null }))); };
  const toggleMessagePin = async (item) => { if (!selected || !item?.id || item.deletedAt || pinningMessageId === String(item.id)) return; setPinningMessageId(String(item.id)); const result = item.pinned ? await unpinChatMessage(selected, item.id) : await pinChatMessage(selected, item.id); setPinningMessageId(""); if (result.error) return toast?.(apiErrorMessage(result)); applyPinnedMessages(result.data?.pinnedMessages || []); toast?.(item.pinned ? "Message unpinned." : "Message pinned."); };
  const focusPinnedMessage = async (pin) => { const messageId = String(pin?.message?.id || ""); if (!messageId) return; setShowPinnedMessages(false); setMessageSearch(""); setSearchResults(null); setMediaOnly(false); if (!messages.some((item) => String(item.id) === messageId)) { let cursor = olderCursor; let nextCursor = cursor; while (nextCursor && !messages.some((item) => String(item.id) === messageId)) { const result = await getChatMessages(selected, { limit: 50, cursor: nextCursor }); if (result.error) return toast?.(apiErrorMessage(result)); const rows = result.data?.items || []; rows.forEach((item) => seenMessages.current.add(String(item.id))); setMessages((old) => [...rows.filter((item) => !old.some((existing) => String(existing.id) === String(item.id))), ...old]); if (result.data?.pinnedMessages) applyPinnedMessages(result.data.pinnedMessages); nextCursor = result.data?.nextCursor || ""; setOlderCursor(nextCursor); if (rows.some((item) => String(item.id) === messageId)) break; } } requestAnimationFrame(() => { const target = messageListRef.current?.querySelector(`[data-message-id="${messageId}"]`); target?.scrollIntoView({ behavior: "smooth", block: "center" }); setHighlightedMessageId(messageId); clearTimeout(highlightTimer.current); highlightTimer.current = setTimeout(() => setHighlightedMessageId(""), 1800); }); };
  const saveChatSetting = async (key, nextValue, extra = {}, targetChat = menuTarget || current) => { if (!targetChat) return false; const value = nextValue === undefined ? !targetChat.mySettings?.[key] : nextValue; const result = await updateChatSettings(targetChat._id, { ...extra, [key]: value }); if (result.error) { toast?.(apiErrorMessage(result)); return false; } setChats((old) => sortChats(old.map((chat) => String(chat._id) === String(targetChat._id) ? { ...chat, mySettings: result.data.settings } : chat))); return true; };
  const patchRelationship = (patch, targetChat = menuTarget || current) => { if (!targetChat || targetChat.group) return; setChats((old) => old.map((chat) => String(chat._id) === String(targetChat._id) ? { ...chat, relationship: { ...(chat.relationship || {}), ...patch } } : chat)); };
  const openProfile = async () => { setMenuOpen(false); if (!menuOtherPerson?._id || profileLoading) return; setProfileLoading(true); const result = await getUserProfileResult(menuOtherPerson._id); setProfileLoading(false); if (result.error) return toast?.(apiErrorMessage(result)); const profile = result.data?.user || null; setProfilePreview(profile); if (profile) toast?.(`${profile.name}${profile.story ? `: ${profile.story}` : ""}`); };
  const requestFriendship = async () => { setMenuOpen(false); if (!menuOtherPerson?._id || menuTarget?.relationship?.status !== "none" || !menuTarget?.relationship?.requestAllowed) return; const result = await sendFriendRequest(menuOtherPerson._id); if (result.error) return toast?.(apiErrorMessage(result)); patchRelationship({ status: "pending-sent", requestAllowed: false }); toast?.("Friend request sent."); };
  const unfriend = async () => { setMenuOpen(false); if (!menuOtherPerson?._id || menuTarget?.relationship?.status !== "friends") return; if (!window.confirm(`Unfriend ${menuOtherPerson.name || "this person"}? Your conversation history will remain available.`)) return; const result = await removeFriend(menuOtherPerson._id); if (result.error) return toast?.(apiErrorMessage(result)); patchRelationship({ status: "none", requestAllowed: Boolean(result.data?.requestAllowed) }); toast?.("Friend removed."); loadChats(selected); };
  const block = async () => { setMenuOpen(false); if (!menuOtherPerson?._id || menuTarget?.relationship?.blockedByMe) return; if (!window.confirm(`Block ${menuOtherPerson.name || "this person"}? They will no longer be able to message or interact with you.`)) return; const result = await blockUser(menuOtherPerson._id); if (result.error) return toast?.(apiErrorMessage(result)); patchRelationship({ blockedByMe: true }); toast?.("User blocked."); };
  const unblock = async () => { setMenuOpen(false); if (!menuOtherPerson?._id || !menuTarget?.relationship?.blockedByMe) return; const result = await unblockUser(menuOtherPerson._id); if (result.error) return toast?.(apiErrorMessage(result)); patchRelationship({ blockedByMe: false }); toast?.("User unblocked."); };
  const leaveGroup = async () => { setMenuOpen(false); if (!menuTarget?.group || !window.confirm("Leave this group? Your existing conversation history will remain with the group.")) return; const result = await leaveChat(menuTarget._id); if (result.error) return toast?.(apiErrorMessage(result)); setChats((old) => old.filter((chat) => String(chat._id) !== String(menuTarget._id))); if (String(selected) === String(menuTarget._id)) { setSelected(""); setShowGroupInfo(false); history.replaceState({}, "", "/chat"); } toast?.("You left the group."); };
  const openGroupInfo = () => { setMenuOpen(false); if (!menuTarget) return; setSelected(menuTarget._id); history.replaceState({}, "", `/chat?conversation=${menuTarget._id}`); setShowGroupInfo(true); };
  const conversationMenu = menuOpen && menuTarget && h("div", { ref: conversationMenuRef, className: "conversation-menu neu-raised", style: menuPosition || undefined, role: "menu", "aria-label": `${name(menuTarget)} conversation options` }, menuTarget.group ? h(React.Fragment, null, menuItem(Info, "View group information", openGroupInfo), menuItem(Users, "View group members", openGroupInfo), h("div", { className: "conversation-menu-separator" })) : !menuRelationship.blockedByMe && !menuRelationship.blockedByThem && menuItem(UserRound, profileLoading ? "Loading profile…" : "View profile", openProfile, { disabled: profileLoading }), h("div", { className: "conversation-menu-separator" }), menuItem(Pin, menuTarget.mySettings?.pinned ? "Unpin conversation" : "Pin conversation", () => updateConversationSetting("pinned"), { active: menuTarget.mySettings?.pinned }), h("div", { className: "conversation-menu-group" }, menuItem(VolumeX, menuTarget.mySettings?.muted ? "Unmute notifications" : "Mute notifications", toggleMuteMenu, { active: menuTarget.mySettings?.muted }), !menuTarget.mySettings?.muted && showMuteOptions && h("div", { className: "conversation-mute-options", role: "group", "aria-label": "Mute duration" }, [["8h", "8 hours"], ["1w", "1 week"], ["always", "Always"]].map(([value, label]) => h("button", { type: "button", key: value, className: "conversation-mute-option", onClick: (event) => { event.stopPropagation(); muteFor(value); } }, h(Clock3, { size: 13 }), label)))), menuItem(Archive, menuTarget.mySettings?.archived ? "Unarchive conversation" : "Archive conversation", () => updateConversationSetting("archived"), { active: menuTarget.mySettings?.archived }), !menuTarget.group && h("div", { className: "conversation-menu-separator" }), !menuTarget.group && !menuRelationship.blockedByMe && !menuRelationship.blockedByThem && menuRelationship.status === "none" && menuRelationship.requestAllowed && menuItem(UserPlus, "Add friend", requestFriendship), !menuTarget.group && !menuRelationship.blockedByMe && !menuRelationship.blockedByThem && menuRelationship.status === "pending-sent" && menuItem(Clock3, "Friend request sent", () => {}, { disabled: true }), !menuTarget.group && !menuRelationship.blockedByMe && !menuRelationship.blockedByThem && menuRelationship.status === "pending-received" && menuItem(Clock3, "Friend request received", () => {}, { disabled: true }), !menuTarget.group && !menuRelationship.blockedByMe && !menuRelationship.blockedByThem && menuRelationship.status === "friends" && menuItem(UserMinus, "Unfriend", unfriend, { danger: true }), !menuTarget.group && menuItem(menuRelationship.blockedByMe ? UserRound : Ban, menuRelationship.blockedByMe ? "Unblock user" : "Block user", menuRelationship.blockedByMe ? unblock : block, { danger: !menuRelationship.blockedByMe }), menuTarget.group && h("div", { className: "conversation-menu-separator" }), menuTarget.group && menuItem(LogOut, "Leave group", leaveGroup, { danger: true }));
  const conversationSearch = h(React.Fragment, null, current && showConversationSearch && h("div", { className: "conversation-search-bar" }, h(Search, { size: 15 }), h("input", { ref: conversationSearchRef, className: "input", type: "search", value: messageSearch, onChange: (e) => setMessageSearch(e.target.value), placeholder: "Search this conversation", "aria-label": "Search messages" }), h("button", { type: "button", className: "conversation-search-close", onClick: () => { setShowConversationSearch(false); setMessageSearch(""); }, "aria-label": "Close conversation search" }, h(X, { size: 15 }))), profilePreview && h("div", { className: "conversation-profile-backdrop", onMouseDown: (event) => event.target === event.currentTarget && setProfilePreview(null) }, h("section", { className: "conversation-profile-card neu-raised", role: "dialog", "aria-modal": "true", "aria-labelledby": "conversation-profile-title" }, h("div", { className: "between conversation-profile-head" }, h("div", { className: "eyebrow orange" }, "Profile"), h("button", { type: "button", className: "icon-btn", onClick: () => setProfilePreview(null), "aria-label": "Close profile" }, h(X, { size: 15 }))), h(Avatar, { name: profilePreview.name, src: profilePreview.avatarUrl, className: "avatar large" }), h("h3", { id: "conversation-profile-title", className: "serif" }, profilePreview.name), h("p", { className: "muted" }, profilePreview.story || "A FeelTok connection"), profilePreview.status?.text && h("small", { className: "conversation-profile-status" }, profilePreview.status.text), h("button", { type: "button", className: "btn btn-soft", onClick: () => setProfilePreview(null) }, "Close"))));
  const start = async (event) => {
    event.preventDefault();
    const required = newGroup ? 2 : 1;
    if (newFriends.length < required || creatingChat) return;
    setCreatingChat(true);
    const result = await createChat({ participantIds: newFriends, title: newGroup && newTitle.trim() ? newTitle.trim() : undefined });
    setCreatingChat(false);
    if (result.error) return toast?.(apiErrorMessage(result));
    const chat = result.data?.chat;
    if (!chat?._id) return toast?.("The conversation could not be opened. Please try again.");
    setChats((old) => sortChats([chat, ...old.filter((item) => String(item._id) !== String(chat._id))]));
    setSelected(chat._id);
    selectedRef.current = String(chat._id);
    history.replaceState({}, "", `/chat?conversation=${chat._id}`);
    setNewChat(false); setNewGroup(false); setNewFriends([]); setNewTitle(""); setShowGroupInfo(false);
    loadChats(chat._id);
    toast?.(newGroup ? "Group created. Start the conversation!" : "Conversation opened.");
  };
  const unreadConversationCount = useMemo(() => chats.filter((chat) => !chat.mySettings?.archived && (chat.unreadCount || 0) > 0).length, [chats]);
  const archivedConversationCount = useMemo(() => chats.filter((chat) => Boolean(chat.mySettings?.archived)).length, [chats]);
  const matchesFilter = (chat) => {
    const archived = Boolean(chat.mySettings?.archived);
    if (viewingArchived) return archived;
    if (archived) return false;
    if (conversationFilter === "groups") return Boolean(chat.group);
    if (conversationFilter === "unread") return (chat.unreadCount || 0) > 0;
    return true;
  };
  const rows = sortChats(chats.filter((chat) => matchesFilter(chat) && name(chat).toLowerCase().includes(search.trim().toLowerCase()))).map((chat) => {
    const members = groupMembers(chat);
    const person = members[0];
    const memberOnline = chat.group ? members.some((member) => Boolean(presenceFor(member).online)) : Boolean(person && presenceFor(person).online);
    const avatar = chat.group
      ? h("span", { className: "conversation-avatar-wrap" }, h("span", { className: "group-avatar-stack", "aria-hidden": "true" }, members.slice(0, 2).map((member, index) => h(Avatar, { key: member._id, className: `avatar group-avatar-member member-${index + 1}`, name: member.name, src: member.avatarUrl })), h("i", null, h(Users, { size: 12 }))), memberOnline && h("i", { className: "online-indicator", title: "Online", "aria-label": "Online" }))
      : h("span", { className: "conversation-avatar-wrap" }, h(Avatar, { className: "avatar", name: person?.name || name(chat), src: person?.avatarUrl }), memberOnline && h("i", { className: "online-indicator", title: "Online", "aria-label": "Online" }));
    const senderName = chat.lastMessage?.sender?.name;
    const preview = chat.lastMessage ? `${chat.group && senderName ? `${senderName}: ` : ""}${chat.lastMessage.body || "Attachment"}` : "Start a conversation";
    return h("div", { key: chat._id, role: "button", tabIndex: 0, className: `convo ${chat.group ? "group-convo" : ""} ${String(selected) === String(chat._id) ? "active" : ""}`, onClick: () => { setSelected(chat._id); history.replaceState({}, "", `/chat?conversation=${chat._id}`); setShowGroupInfo(false); }, onKeyDown: (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.currentTarget.click(); } } }, avatar, h("span", { className: "convo-copy" }, h("b", null, h("span", { className: "conversation-name-label" }, name(chat)), chat.mySettings?.pinned && h("span", { className: "conversation-pin-indicator", title: "Pinned conversation", "aria-label": "Pinned conversation" }, h(Pin, { size: 11 }))), h("small", null, preview), chat.lastMessage?.createdAt && h("time", { className: "muted", dateTime: chat.lastMessage.createdAt }, fmt(chat.lastMessage.createdAt))), h("div", { className: "conversation-card-options" }, h("button", { type: "button", className: "conversation-menu-trigger", onClick: (event) => openConversationMenu(event, chat), "aria-label": `${name(chat)} conversation options`, "aria-haspopup": "menu", "aria-expanded": menuOpen && String(menuTargetId) === String(chat._id) }, h(MoreHorizontal, { size: 17 }))), chat.unreadCount > 0 && h("span", { className: "unread-count" }, chat.unreadCount));
  });
  const emptyFilterMessage = search.trim() ? "No conversations match your search." : viewingArchived ? "No archived conversations yet." : conversationFilter === "groups" ? "No active group conversations yet." : conversationFilter === "unread" ? "You’re all caught up — no unread conversations." : chats.length ? "No active conversations. Check Archived or start a new one." : "Your inbox is empty. Start a conversation with a friend.";
  const messageRows = visible.map((item) => {     const own = String(item.sender?._id || item.sender?.id || item.sender) === String(me?._id);     const seen = (item.readBy || []).some((entry) => String(entry.user?._id || entry.user) !== String(me?._id));     const pinned = Boolean(item.pinned || pinnedMessages.some((pin) => String(pin.message?.id) === String(item.id)));     const pinBusy = pinningMessageId === String(item.id);     const editable = own && !item.deletedAt && Date.now() - new Date(item.createdAt).getTime() <= 900000;     return h("article", { key: item.id, "data-message-id": String(item.id), className: `message ${own ? "mine" : "theirs"} ${pinned ? "pinned-message" : ""} ${highlightedMessageId === String(item.id) ? "message-highlight" : ""}` },       h("div", { className: "message-author-line" }, h("small", { className: "muted" }, own ? "You" : item.sender?.name || "Friend"), pinned && h("span", { className: "message-pin-indicator", title: "Pinned message", "aria-label": "Pinned message" }, h(Pin, { size: 12 }))),       item.replyTo?.body && h("small", { className: "reply-quote" }, `Reply to ${item.replyTo.sender?.name || "message"}: ${item.replyTo.body}`),       item.forwardedFrom && h("small", { className: "forward-label" }, "Forwarded message"),         editingMessage === item.id ? h("div", { className: "edit-inline" }, h("input", { value: editDraft, maxLength: 4000, onChange: (e) => setEditDraft(e.target.value), "aria-label": "Edit message" }), h("button", { onClick: () => saveMessage(item), "aria-label": "Save edit" }, "Save"), h("button", { onClick: () => setEditingMessage(null), "aria-label": "Cancel edit" }, "Cancel")) : h("div", null, item.attachment?.url && h("img", { className: "chat-image", src: assetUrl(item.attachment.url), alt: "Image shared in this conversation" }), item.deletedAt ? h("p", { className: "muted" }, "This message was deleted.") : item.body !== "Shared an image." && h("p", null, item.body), !item.deletedAt && item.editedAt && h("small", { className: "muted", title: fmt(item.editedAt) }, `Edited ${fmt(item.editedAt)}`)),       h("time", { className: "muted" }, fmt(item.createdAt)), own && h("small", { className: `message-receipt ${seen ? "read" : item.deliveredAt ? "delivered" : "sent"}`, title: seen ? "Read" : item.deliveredAt ? "Delivered" : "Sent" }, seen || item.deliveredAt ? h(CheckCheck, { size: 15, "aria-hidden": "true" }) : h(Check, { size: 15, "aria-hidden": "true" }), h("span", { className: "sr-only" }, seen ? "Read" : item.deliveredAt ? "Delivered" : "Sent")),       !item.deletedAt && h("div", { className: "message-actions-visible" }, h("button", { onClick: () => setReplyTarget(item), "aria-label": "Reply to message", title: "Reply" }, h(Reply, { size: 14 })), h("div", { className: "message-reaction-wrap" }, h("button", { type: "button", className: "message-react-trigger", onClick: () => setReactionPicker(reactionPicker === item.id ? "" : item.id), "aria-label": "React to message", title: "React" }, h(Smile, { size: 15 })), reactionPicker === item.id && h("div", { className: "message-reaction-picker", role: "group", "aria-label": "Choose a reaction" }, reactionEmojis.map((emoji, index) => h("button", { key: `${emoji}-${index}`, type: "button", onClick: () => { react(item, emoji); setReactionPicker(""); }, title: emoji, "aria-label": `React with ${emoji}` }, emoji)))), editable && h("button", { onClick: () => { setEditingMessage(item.id); setEditDraft(item.body); }, "aria-label": "Edit message", title: "Edit" }, h(Pencil, { size: 14 })), own && h("button", { type: "button", onClick: () => removeMessage(item), "aria-label": "Delete message", title: "Delete" }, h(Trash2, { size: 14 })), h("button", { type: "button", disabled: pinBusy, onClick: () => toggleMessagePin(item), "aria-label": pinned ? "Unpin message" : "Pin message", title: pinned ? "Unpin message" : "Pin message" }, h(Pin, { size: 14 })), h("button", { type: "button", onClick: () => setForwarding(forwarding === item.id ? null : item.id), "aria-label": "Forward message", title: "Forward" }, h(Forward, { size: 14 }))),       (item.reactions || []).length > 0 && h("div", { className: "message-reactions" }, [...(item.reactions || []).reduce((groups, reaction) => { const emoji = reactionEmoji(reaction); const group = groups.get(emoji) || []; group.push(reaction); groups.set(emoji, group); return groups; }, new Map())].map(([emoji, group]) => { const popupOpen = reactionPopup?.messageId === String(item.id) && reactionPopup?.emoji === emoji; const mine = group.some((reaction) => reactionUserId(reaction) === String(me?._id)); return h("span", { key: emoji, ref: popupOpen ? reactionPopupRef : undefined, className: "message-reaction-wrap message-reaction-badge-wrap" }, h("button", { type: "button", className: "message-reaction", onClick: (event) => { event.stopPropagation(); setReactionPopup((old) => old?.messageId === String(item.id) && old?.emoji === emoji ? null : { messageId: String(item.id), emoji }); }, "aria-label": emoji + " reaction" + (group.length > 1 ? ", " + group.length + " reactions" : ""), "aria-expanded": popupOpen }, emoji, group.length > 1 && h("b", { className: "message-reaction-count" }, group.length)), popupOpen && h("div", { className: "message-reaction-popover", role: "dialog", "aria-label": emoji + " reactions" }, h("div", { className: "message-reaction-popover-head" }, h("span", { className: "message-reaction-popover-emoji", "aria-hidden": "true" }, emoji), h("strong", null, group.length + " " + (group.length === 1 ? "reaction" : "reactions"))), h("div", { className: "message-reaction-popover-users" }, group.map((reaction, index) => { const person = reactionUserDetails(reaction, current, me); return h("div", { className: "message-reaction-popover-user", key: (person.id || "participant") + "-" + index }, h(Avatar, { className: "avatar", name: person.name, src: person.avatarUrl }), h("span", null, person.name)); })), mine && h("button", { type: "button", className: "message-reaction-remove", disabled: reactionRemoving === String(item.id) + ":" + emoji, onClick: (event) => { event.stopPropagation(); removeReaction(item, emoji); } }, reactionRemoving === String(item.id) + ":" + emoji ? "Removing…" : "Remove reaction"))) })),       forwarding === item.id && h("div", { className: "forward-targets" }, h("span", null, "Forward to"), chats.filter((chat) => String(chat._id) !== String(selected)).map((chat) => h("button", { key: chat._id, onClick: () => forward(item, chat._id) }, name(chat)))));   });
  const pinnedPreview = pinnedMessages[0]?.message; const pinnedPreviewText = pinnedPreview?.attachment?.url ? "Image message" : pinnedPreview?.body || "Pinned message"; const pinnedMessageBanner = pinnedPreview && h("section", { className: "pinned-message-banner", "aria-label": "Pinned messages" }, h("div", { className: "pinned-message-banner-row" }, h("button", { type: "button", className: "pinned-message-preview", onClick: () => focusPinnedMessage(pinnedMessages[0]), "aria-label": "Go to the most recently pinned message" }, h(Pin, { size: 15 }), h("span", { className: "pinned-message-copy" }, h("b", null, "Pinned message"), h("small", null, `${pinnedPreview.sender?.name || "Someone"} · ${pinnedPreviewText}`))), h("button", { type: "button", className: "pinned-message-count", onClick: () => setShowPinnedMessages((value) => !value), "aria-expanded": showPinnedMessages, "aria-label": pinnedMessages.length > 1 ? `View all ${pinnedMessages.length} pinned messages` : "Manage pinned message" }, pinnedMessages.length > 1 ? `${pinnedMessages.length} pinned` : "View")), showPinnedMessages && h("div", { className: "pinned-message-list", role: "list", "aria-label": "All pinned messages" }, pinnedMessages.map((pin) => h("div", { className: "pinned-message-row", role: "listitem", key: String(pin.message.id) }, h("button", { type: "button", className: "pinned-message-row-link", onClick: () => focusPinnedMessage(pin) }, h(Pin, { size: 13 }), h("span", null, h("b", null, pin.message.sender?.name || "Someone"), h("small", null, pin.message.attachment?.url ? "Image message" : pin.message.body || "Pinned message"))), h("button", { type: "button", className: "pinned-message-unpin", onClick: (event) => { event.stopPropagation(); toggleMessagePin(pin.message); }, "aria-label": `Unpin message from ${pin.message.sender?.name || "conversation"}` }, h(X, { size: 13 }))))) );
  const thread = current ? h(React.Fragment, null, h("header", { className: "chat-header between" }, h("div", { className: "chat-title-wrap" }, h("button", { className: "chat-back", "aria-label": "Back to conversations", onClick: () => { setSelected(""); setLoading(false); history.replaceState({}, "", "/chat"); } }, h(ArrowLeft, { size: 18 })), h("div", null, h("h2", { className: "serif" }, name(current)), h("small", { className: "muted" }, current.group ? `${current.participants?.length || 0} participants` : otherOnline ? "Online" : formatLastSeen(otherPresence.lastSeenAt) || "Offline"))), h("span", { className: "muted", role: "status" }, connected ? "Connected" : "Reconnecting…")), pinnedMessageBanner, h("button", { className: "shared-media-toggle", onClick: () => setMediaOnly(!mediaOnly), "aria-pressed": mediaOnly }, mediaOnly ? "All messages" : "Shared images"), h("input", { className: "input", type: "search", value: messageSearch, onChange: (e) => setMessageSearch(e.target.value), placeholder: "Search this conversation", "aria-label": "Search messages" }), searchError && h("small", { className: "chat-search-error", role: "alert" }, searchError), conversationSearch, h("div", { className: "message-list", ref: messageListRef }, !messageSearch && olderCursor && h("button", { type: "button", className: "btn btn-soft chat-load-older", disabled: olderLoading, onClick: loadOlder }, olderLoading ? "Loading older messages..." : "Load older messages"), loading || searchLoading ? h("p", { className: "muted" }, "Searching messages…") : messageRows.length ? messageRows : h("p", { className: "muted" }, messageSearch ? "No messages match your search." : "No messages yet. Say hello."), h("div", { ref: endRef })), typing && h("div", { className: "chat-typing", role: "status", "aria-label": "Someone is typing" }, h("span", null, "Typing"), h("i"), h("i"), h("i")), replyTarget && h("div", { className: "reply-composer" }, h("span", null, `Replying to ${replyTarget.sender?.name || "message"}: ${replyTarget.body}`), h("button", { type: "button", onClick: () => setReplyTarget(null), "aria-label": "Cancel reply" }, h(X, { size: 15 }))), interactionBlocked && h("div", { className: "chat-blocked-notice", role: "status" }, relationship.blockedByMe ? "You blocked this person. Unblock them to resume messaging." : "Messaging is unavailable with this person."), h("form", { className: "chat-composer glass", onSubmit: send }, attachmentPreview && h("div", { className: "chat-attachment-preview" }, h("img", { src: attachmentPreview, alt: "Image ready to send" }), h("button", { type: "button", className: "icon-btn", "aria-label": "Remove attachment", onClick: () => setAttachmentFile(null) }, h(X, { size: 15 }))), h("label", { className: "chat-image-button", title: "Attach image" }, h(ImagePlus, { size: 18 }), h("input", { type: "file", disabled: interactionBlocked, accept: "image/jpeg,image/png,image/webp", onChange: (e) => { sendClientId.current = null; setAttachmentFile(e.target.files?.[0] || null); }, "aria-label": "Attach image" })), h("input", { disabled: interactionBlocked, value: text, maxLength: 4000, onChange: (e) => { sendClientId.current = null; setText(e.target.value); socketRef.current?.emit("typing", { chatId: selected, typing: Boolean(e.target.value) }); clearTimeout(localTypingTimer.current); if (e.target.value) localTypingTimer.current = setTimeout(() => socketRef.current?.emit("typing", { chatId: selected, typing: false }), 1400); }, placeholder: "Write a message...", "aria-label": "Message" }), uploading && h("small", { role: "status" }, "Uploading image..."), h("button", { className: "icon-btn", type: "submit", disabled: interactionBlocked || busy || (!text.trim() && !attachmentFile), "aria-label": "Send message" }, h(Send, { size: 17 })))) : h("div", { className: "card empty-state" }, h(MessageCircle, { size: 28 }), h("p", null, "Choose a conversation or start one with a friend."));
  return h(React.Fragment, null, h("div", { className: `chat-layout enhanced-chat messages-page ${selected ? "thread-open" : ""}` }, h("aside", { className: "chat-list", ref: chatListRef }, h("div", { className: "between messages-sidebar-heading" }, h("div", null, h("div", { className: "eyebrow" }, "Stay connected"), h("h2", { className: "serif" }, "Messages")), h("button", { className: "icon-btn", onClick: () => setNewChat(!newChat), "aria-label": "Start conversation" }, h(Plus, { size: 18 }))), h("div", { className: "conversation-filters", role: "group", "aria-label": "Filter conversations" }, [["all", "All"], ["groups", "Groups"], ["unread", "Unread"]].map(([key, label]) => h("button", { key, type: "button", className: `conversation-filter-pill ${!viewingArchived && conversationFilter === key ? "active" : ""}`, "aria-pressed": !viewingArchived && conversationFilter === key, onClick: () => { setViewingArchived(false); setConversationFilter(key); } }, h("span", null, label), key === "unread" && h("span", { className: `conversation-filter-count ${unreadConversationCount ? "" : "is-zero"}`, "aria-label": `${unreadConversationCount} unread conversations` }, unreadConversationCount)))), newChat && h("form", { className: "card new-chat-form", onSubmit: start }, h("fieldset", { className: "new-chat-mode" }, h("legend", null, "Start a conversation"), h("label", null, h("input", { type: "radio", name: "conversation-mode", checked: !newGroup, onChange: () => { setNewGroup(false); setNewFriends((old) => old.slice(0, 1)); } }), " One person"), h("label", null, h("input", { type: "radio", name: "conversation-mode", checked: newGroup, onChange: () => setNewGroup(true) }), " Group")), friends.length ? newGroup ? h("div", { className: "new-chat-friends", role: "group", "aria-label": "Choose group members" }, friends.map((friend) => h("label", { className: "new-chat-person", key: friend._id }, h("input", { type: "checkbox", checked: newFriends.includes(friend._id), onChange: (event) => setNewFriends((old) => event.target.checked ? [...new Set([...old, friend._id])] : old.filter((id) => id !== friend._id)) }), h(Avatar, { className: "avatar", name: friend.name, src: friend.avatarUrl }), h("span", null, friend.name)))) : h("label", { className: "field" }, h("span", null, "Choose one friend"), h("select", { className: "input", required: true, value: newFriends[0] || "", onChange: (event) => setNewFriends(event.target.value ? [event.target.value] : []) }, h("option", { value: "" }, "Choose a friend"), friends.map((friend) => h("option", { key: friend._id, value: friend._id }, friend.name)))) : h(FriendDiscovery, { toast, compact: true, onFriendsChange: (rows) => { setFriends(rows); if (!newGroup) setNewFriends((old) => old.length ? old : rows.slice(0, 1).map((friend) => friend._id)); } }), newGroup && h("div", { className: "group-selection-summary", role: "status" }, h(Users, { size: 15 }), h("span", null, `${newFriends.length} of at least 2 friends selected`), newFriends.length > 0 && h("small", null, friends.filter((friend) => newFriends.includes(friend._id)).map((friend) => friend.name).join(", "))), newGroup && newFriends.length > 1 && h("input", { className: "input", maxLength: 120, placeholder: "Group name (optional)", value: newTitle, onChange: (e) => setNewTitle(e.target.value), "aria-label": "Group name" }), h("button", { className: "btn btn-primary", disabled: creatingChat || !newFriends.length || (newGroup && newFriends.length < 2) }, creatingChat ? "Creating..." : newGroup ? `Create group (${newFriends.length + 1})` : "Open conversation")),h("label", { className: "chat-search" }, h(Search, { size: 15 }), h("input", { value: search, onChange: (e) => setSearch(e.target.value), placeholder: "Find a conversation", "aria-label": "Search conversations" })), h("button", { type: "button", className: `archived-entry ${viewingArchived ? "is-active" : ""}`, "aria-pressed": viewingArchived, "aria-label": viewingArchived ? `Back to conversations (${archivedConversationCount} archived)` : `Archived (${archivedConversationCount})`, onClick: () => setViewingArchived((value) => !value) }, h("span", { className: "archived-entry-icon", "aria-hidden": "true" }, h(viewingArchived ? ArrowLeft : Archive, { size: 15 })), h("span", { className: "archived-entry-label" }, "Archived"), h("span", { className: "archived-entry-count" }, archivedConversationCount)), error && h("div", { className: "chat-error", role: "alert" }, error, h("button", { onClick: loadChats }, "Retry")), loading && !chats.length ? h("div", { className: "card chat-loading" }, "Loading conversations…") : rows, !loading && !rows.length && h("p", { className: "muted chat-empty" }, emptyFilterMessage), conversationCursor && h("button", { type: "button", className: "btn btn-soft chat-load-older", disabled: conversationLoadingMore, onClick: loadMoreConversations }, conversationLoadingMore ? "Loading more conversations…" : "Load more conversations"), h("button", { className: "icon-btn chat-refresh", onClick: loadChats, "aria-label": "Refresh conversations" }, h(RotateCw, { size: 15 }))), h("main", { className: "chat-thread" }, thread, current?.group && showGroupInfo && h("section", { className: "chat-group-info card", "aria-label": "Group details" }, h("div", { className: "between chat-group-info-head" }, h("div", null, h("div", { className: "eyebrow" }, "Group conversation"), h("h3", { className: "serif" }, name(current)), h("small", { className: "muted" }, `${current.participants?.length || 0} members`)), h("button", { type: "button", className: "icon-btn", onClick: () => setShowGroupInfo(false), "aria-label": "Close group details" }, h(X, { size: 16 }))), h("div", { className: "chat-group-member-list" }, (current.participants || []).map((member) => h("div", { className: "chat-group-member", key: member._id }, h(Avatar, { className: "avatar", name: member.name, src: member.avatarUrl }), h("span", null, h("b", null, String(member._id) === String(me?._id) ? `${member.name} (you)` : member.name), h("small", { className: "muted" }, String(member._id) === String(me?._id) ? "You" : "Group member")))))))), conversationMenu);
}
export default ChatSystem;
