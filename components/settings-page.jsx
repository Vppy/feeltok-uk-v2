import React, { useEffect, useRef, useState } from "react";
import { apiErrorMessage, apiRequest, blockUser, changePassword, deactivateAccount, deleteAccount, exportData, getAuthenticatedUserResult, getBlockedUsersResult, getFriendsResult, getSecurityEventsResult, getSessionsResult, logoutAll, muteNotifications, unblockUser, unmuteNotifications, updateDnd, updateNotificationPreferences, updatePrivacy } from "../lib/api.ts";
import Avatar from "./avatar.jsx";
import {
  AlertTriangle,
  Bell,
  Check,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Globe2,
  History,
  Laptop,
  Lock,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Shield,
  Smartphone,
  Trash2,
  UserRound,
  Users,
  X
} from "lucide-react";

const h = React.createElement;

const MUTE_OPTIONS = [
  ["30m", "30 minutes"],
  ["1h", "1 hour"],
  ["8h", "8 hours"],
  ["24h", "24 hours"],
  ["until-enabled", "Until manually enabled"]
];

function validTimezone(value) {
  if (typeof value !== "string") return false;
  try { new Intl.DateTimeFormat("en-US", { timeZone: value }); return true; } catch { return false; }
}

function deviceTimezone() {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return validTimezone(timezone) ? timezone : "Asia/Kolkata";
}

function mutePreference(user) {
  const preferences = user?.notificationPreferences || {};
  if (!preferences.muteLabel) return null;
  if (preferences.muteLabel !== "forever" && (!preferences.muteUntil || new Date(preferences.muteUntil) <= new Date())) return null;
  const value = preferences.muteLabel === "today" ? "24h" : preferences.muteLabel === "forever" ? "until-enabled" : preferences.muteLabel;
  return { value, label: MUTE_OPTIONS.find(([option]) => option === value)?.[1] || "Muted" };
}

const WEEKDAYS = [["mon", "Mon"], ["tue", "Tue"], ["wed", "Wed"], ["thu", "Thu"], ["fri", "Fri"], ["sat", "Sat"], ["sun", "Sun"]];

function go(path) {
  history.pushState({}, "", path);
  dispatchEvent(new Event("popstate"));
  scrollTo(0, 0);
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
  return h("div", { className: "fs-modal-backdrop", onMouseDown: (event) => event.target === event.currentTarget && onClose() }, h("section", { className: "fs-modal neu-raised " + (danger ? "fs-modal-danger" : ""), role: "dialog", "aria-modal": "true", "aria-labelledby": "settings-dialog-title", tabIndex: -1, ref: dialogRef }, h("div", { className: "fs-modal-head" }, h("div", null, h("span", { className: "eyebrow orange" }, eyebrow), h("h2", { id: "settings-dialog-title", className: "serif" }, title)), h("button", { className: "icon-btn", type: "button", "aria-label": "Close dialog", onClick: onClose }, h(X, { size: 18 }))), children));
}

function Toggle({ label, description, checked, onChange }) {
  return h("div", { className: "fs-setting-row" }, h("div", null, h("strong", null, label), description && h("small", { className: "muted" }, description)), h("button", { className: "fs-switch " + (checked ? "on" : ""), type: "button", role: "switch", "aria-checked": checked, "aria-label": label, onClick: () => onChange(!checked) }, h("i", null)));
}

function SettingSection({ icon: Icon, eyebrow, title, action, children, className = "" }) {
  return h("section", { className: "fs-section-card neu-raised fs-settings-section " + className }, h("div", { className: "fs-card-heading" }, h("div", { className: "fs-settings-title" }, h("span", { className: "fs-section-icon" }, h(Icon, { size: 17 })), h("div", null, h("span", { className: "eyebrow" }, eyebrow), h("h2", { className: "serif" }, title))), action || null), children);
}

function ChoiceField({ id, label, description, value, options, onChange }) {
  return h("div", { className: "fs-select-field fs-choice-field" }, h("div", null, h("label", { htmlFor: id }, label), description && h("small", { className: "muted" }, description)), h("select", { className: "input", id, value, onChange: (event) => onChange(event.target.value) }, options.map(([optionValue, optionLabel]) => h("option", { value: optionValue, key: optionValue }, optionLabel))));
}

function EmptyState({ icon: Icon, title, children, action }) {
  return h("div", { className: "fs-unavailable-state" }, h("span", { className: "fs-empty-icon" }, h(Icon, { size: 21 })), h("strong", null, title), h("p", { className: "muted" }, children), action || null);
}

function PasswordField({ id, label, value, visible, onChange, onToggle, placeholder }) {
  const input = h("input", { className: "input", id, type: visible ? "text" : "password", value, placeholder, onChange });
  const toggle = h("button", { type: "button", className: "fs-password-toggle", "aria-label": (visible ? "Hide " : "Show ") + label, "aria-pressed": visible, onMouseDown: (event) => event.preventDefault(), onClick: onToggle }, visible ? h(EyeOff, { size: 16 }) : h(Eye, { size: 16 }));
  return h("div", { className: "field" }, h("label", { htmlFor: id }, label), h("div", { className: "fs-password-field" }, input, toggle));
}

function SettingsPage({ onAccountChange, onLogout }) {
  const [privacy, setPrivacy] = useState({ profile: "friends", online: true, seen: true, receipts: true, feelings: "everyone", messages: "friends", requests: "everyone" });
  const [preferences, setPreferences] = useState({ feelings: true, messages: true, requests: true, reactions: true });
  const [dnd, setDnd] = useState({ enabled: false, start: "22:00", end: "07:00", days: ["mon", "tue", "wed", "thu", "sun"], timezone: deviceTimezone() });
  const [mute, setMute] = useState(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState("");
  const [blocked, setBlocked] = useState([]);
  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [friendsLoaded, setFriendsLoaded] = useState(false);
  const [friendsError, setFriendsError] = useState("");
  const [blockSearch, setBlockSearch] = useState("");
  const [selectedBlockFriend, setSelectedBlockFriend] = useState(null);
  const [blockError, setBlockError] = useState("");
  const [blockSubmitting, setBlockSubmitting] = useState(false);
  const [emailDraft, setEmailDraft] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailPasswordVisible, setEmailPasswordVisible] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [emailSubmitting, setEmailSubmitting] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [showPasswords, setShowPasswords] = useState({ current: false, next: false, confirm: false });
  const [deletePasswordVisible, setDeletePasswordVisible] = useState(false);
  const [deactivatePasswordVisible, setDeactivatePasswordVisible] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deactivatePassword, setDeactivatePassword] = useState("");
  const [deactivateError, setDeactivateError] = useState("");
  const [notice, setNotice] = useState("");
  const [account, setAccount] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [securityEvents, setSecurityEvents] = useState([]);
  const [backendError, setBackendError] = useState("");

  useEffect(() => {
    Promise.all([getAuthenticatedUserResult(), getBlockedUsersResult(), getSessionsResult(), getSecurityEventsResult()]).then(([userResult, blockedResult, sessionsResult, eventsResult]) => {
      const failure = [userResult, blockedResult, sessionsResult, eventsResult].find((result) => result.error);
      if (failure) return setBackendError(apiErrorMessage(failure));
      const user = userResult.data?.user;
      if (!user) return setBackendError("Please sign in to access your account.");
      const blockedUsers = blockedResult.data?.users || [];
      const activeSessions = sessionsResult.data || [];
      const events = eventsResult.data || [];
      setAccount(user); onAccountChange?.(user); setBlocked(blockedUsers); setSessions(activeSessions); setSecurityEvents(events); setEmailDraft("");
      const p = user.privacy || {}; const n = user.notificationPreferences || {};
      setPrivacy({ profile: p.profileVisibility || "friends", online: p.onlineStatus !== false, seen: p.lastSeen !== false, receipts: p.readReceipts !== false, feelings: p.whoCanSendFeelings || "everyone", messages: p.whoCanSendMessages || "friends", requests: p.whoCanSendFriendRequests || "everyone" });
      setPreferences({ feelings: n.feelings !== false, messages: n.messages !== false, requests: n.friendRequests !== false, reactions: n.reactions !== false });
      const savedDnd = user.dnd || {};
      setDnd({ ...dnd, ...savedDnd, timezone: validTimezone(savedDnd.timezone) ? savedDnd.timezone : deviceTimezone() }); setMute(mutePreference(user));
    }).catch(() => setBackendError("Unable to connect to the server."));
  }, []);

  const updateNotice = (message) => { setNotice(message); window.setTimeout(() => setNotice(""), 4500); };
  const closeEmailDialog = () => { setEmailOpen(false); setEmailDraft(""); setEmailPassword(""); setEmailPasswordVisible(false); setEmailError(""); setEmailSubmitting(false); };
  const openEmailDialog = () => { setEmailDraft(""); setEmailPassword(""); setEmailPasswordVisible(false); setEmailError(""); setEmailOpen(true); };
  const closePasswordDialog = () => { setPasswordOpen(false); setPasswordError(""); setPasswords({ current: "", next: "", confirm: "" }); setShowPasswords({ current: false, next: false, confirm: false }); setPasswordSubmitting(false); };
  const openPasswordDialog = () => { setPasswords({ current: "", next: "", confirm: "" }); setShowPasswords({ current: false, next: false, confirm: false }); setPasswordError(""); setPasswordOpen(true); };
  const closeBlockDialog = () => { setBlockOpen(false); setBlockSearch(""); setSelectedBlockFriend(null); setBlockError(""); setBlockSubmitting(false); };
  const openBlockDialog = () => {
    setBlockOpen(true); setBlockSearch(""); setSelectedBlockFriend(null); setBlockError(""); setFriendsError("");
    if (friendsLoaded || friendsLoading) return;
    setFriendsLoading(true);
    getFriendsResult().then((result) => {
      if (result.error) return setFriendsError(apiErrorMessage(result));
      setFriends(result.data?.friends || []); setFriendsLoaded(true);
    }).catch(() => setFriendsError("Unable to load your friends right now.")).finally(() => setFriendsLoading(false));
  };
  const savePrivacy = async (next) => {
    const previous = privacy;
    setPrivacy(next);
    const result = await updatePrivacy({ profileVisibility: next.profile, onlineStatus: next.online, lastSeen: next.seen, readReceipts: next.receipts, whoCanSendFeelings: next.feelings, whoCanSendMessages: next.messages, whoCanSendFriendRequests: next.requests });
    if (result.error) { setPrivacy(previous); updateNotice(result.error.message); } else updateNotice("Privacy settings saved.");
  };
  const savePreferences = async (next) => { const previous = preferences; setPreferences(next); const result = await updateNotificationPreferences({ feelings: next.feelings, messages: next.messages, friendRequests: next.requests, reactions: next.reactions }); if (result.error) { setPreferences(previous); updateNotice(result.error.message); } else { window.dispatchEvent(new CustomEvent("feeltok-notifications-refresh")); updateNotice("Notification preferences saved."); } };
  const saveDnd = async (next) => { const previous = dnd; setDnd(next); const result = await updateDnd(next); if (result.error) { setDnd(previous); updateNotice(result.error.message); } else updateNotice("Do Not Disturb settings saved."); };
  const updateMute = async (next) => { const result = next ? await muteNotifications(next.value) : await unmuteNotifications(); if (result.error) return updateNotice(result.error.message); setMute(next); updateNotice(next ? "Notifications muted for " + next.label + "." : "Notifications unmuted."); };
  const submitEmail = async (event) => {
    event.preventDefault();
    const nextEmail = emailDraft.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(nextEmail)) return setEmailError("Enter a valid new email address.");
    if (nextEmail === String(account?.email || "").toLowerCase()) return setEmailError("Your new email address must be different from your current address.");
    if (!emailPassword) return setEmailError("Enter your current password.");
    if (emailSubmitting) return;
    setEmailSubmitting(true); setEmailError("");
    try {
      const result = await apiRequest("/users/me/email", { method: "PATCH", body: { email: nextEmail, currentPassword: emailPassword } });
      if (result.error) return setEmailError(result.error.message);
      closeEmailDialog(); updateNotice("Email change request sent for verification.");
    } catch (error) {
      console.error("[settings-email] request failed", error);
      setEmailError("The email change request could not be sent. Please try again.");
    } finally {
      setEmailSubmitting(false);
    }
  };
  const submitPassword = async (event) => {
    event.preventDefault();
    if (!passwords.current) return setPasswordError("Enter your current password.");
    if (passwords.next.length < 8) return setPasswordError("Use at least 8 characters for the new password.");
    if (passwords.next !== passwords.confirm) return setPasswordError("The new passwords do not match.");
    setPasswordError("");
    if (passwordSubmitting) return;
    setPasswordSubmitting(true);
    try {
      const result = await changePassword(passwords.current, passwords.next);
      if (result.error) return setPasswordError(result.error.message);
      closePasswordDialog();
      updateNotice("Password changed.");
    } finally {
      setPasswordSubmitting(false);
    }
  };
  const submitBlock = async (event) => {
    event.preventDefault();
    if (!selectedBlockFriend || blockSubmitting) return;
    setBlockSubmitting(true); setBlockError("");
    try {
      const result = await blockUser(selectedBlockFriend.id);
      if (result.error) return setBlockError(result.error.message);
      if (!result.data?.user) return setBlockError("The user could not be blocked. Please try again.");
      setBlocked((items) => items.some((item) => String(item.id || item._id) === String(selectedBlockFriend.id)) ? items : [...items, result.data.user]); closeBlockDialog(); updateNotice("User blocked.");
    } finally {
      setBlockSubmitting(false);
    }
  };
  const submitDelete = async (event) => { event.preventDefault(); if (!deletePassword) return setDeleteError("Enter your password to continue."); const result = await deleteAccount(deletePassword); if (result.error) return setDeleteError(result.error.message); setDeleteOpen(false); onLogout?.(); go("/auth"); };
  const submitDeactivate = async (event) => { event.preventDefault(); if (!deactivatePassword) return setDeactivateError("Enter your password to continue."); const result = await deactivateAccount(deactivatePassword); if (result.error) return setDeactivateError(result.error.message); setDeactivateOpen(false); onLogout?.(); go("/auth"); };
  const toggleDay = (day) => saveDnd({ ...dnd, days: dnd.days.includes(day) ? dnd.days.filter((value) => value !== day) : [...dnd.days, day] });

  const accountSection = h(SettingSection, { icon: UserRound, eyebrow: "Account", title: "Your account" }, h("div", { className: "fs-account-row" }, h("span", { className: "fs-account-icon" }, h(Mail, { size: 18 })), h("div", null, h("small", { className: "muted" }, "Email address"), h("strong", null, account?.email || "Not loaded")), h("button", { className: "btn btn-soft", type: "button", onClick: openEmailDialog }, "Change email", h(ChevronRight, { size: 14 }))), h("div", { className: "fs-account-actions" }, h("button", { className: "btn btn-plain", type: "button", onClick: openPasswordDialog }, h(Lock, { size: 15 }), " Change password")));

  const privacySection = h(SettingSection, { icon: Eye, eyebrow: "Privacy", title: "Choose your visibility" }, h("div", { className: "fs-choice-stack" }, h(ChoiceField, { id: "profile-visibility", label: "Profile visibility", description: "Choose who can see your profile overview.", value: privacy.profile, onChange: (value) => savePrivacy({ ...privacy, profile: value }), options: [["friends", "Friends only"], ["private", "Only me"], ["everyone", "Everyone"]] }), h(Toggle, { label: "Online status", description: "Let friends see when you are around.", checked: privacy.online, onChange: (value) => savePrivacy({ ...privacy, online: value }) }), h(Toggle, { label: "Last seen", description: "Show when you were last active.", checked: privacy.seen, onChange: (value) => savePrivacy({ ...privacy, seen: value }) }), h(Toggle, { label: "Read receipts", description: "Let people know when you have read a message.", checked: privacy.receipts, onChange: (value) => savePrivacy({ ...privacy, receipts: value }) })));

  const notificationToggles = h("div", { className: "fs-setting-list" }, h(Toggle, { label: "Received feelings", description: "When someone sends you a Hi Six feeling.", checked: preferences.feelings, onChange: (value) => savePreferences({ ...preferences, feelings: value }) }), h(Toggle, { label: "New messages", description: "When a new conversation update is available.", checked: preferences.messages, onChange: (value) => savePreferences({ ...preferences, messages: value }) }), h(Toggle, { label: "Friend requests", description: "When someone wants to connect.", checked: preferences.requests, onChange: (value) => savePreferences({ ...preferences, requests: value }) }), h(Toggle, { label: "Reactions", description: "When someone responds to a feeling you shared.", checked: preferences.reactions, onChange: (value) => savePreferences({ ...preferences, reactions: value }) }));
  const muteSummary = h("div", { className: "fs-mute-summary" }, h(Clock, { size: 16 }), h("div", null, h("strong", null, mute ? "Notifications muted" : "Temporary mute"), h("small", { className: "muted" }, mute ? mute.label : "Notifications are not muted.")), h("button", { className: "btn btn-soft", type: "button", onClick: () => updateMute(mute ? null : { value: "1h", label: "1 hour" }) }, mute ? "Unmute" : "Mute for 1 hour"));
  const notificationSection = h(SettingSection, { icon: Bell, eyebrow: "Notifications", title: "Choose what finds you" }, notificationToggles, muteSummary);

  const privacyControls = h(SettingSection, { icon: Shield, eyebrow: "Boundaries", title: "Who can reach you?" }, h("div", { className: "fs-choice-stack" }, h(ChoiceField, { id: "feeling-privacy", label: "Who can send me feelings?", description: "Control who can send emotional check-ins.", value: privacy.feelings, onChange: (value) => savePrivacy({ ...privacy, feelings: value }), options: [["everyone", "Everyone"], ["friends", "Friends only"], ["no-one", "No one"]] }), h(ChoiceField, { id: "message-privacy", label: "Who can send me messages?", description: "Prepare messaging permissions for future enforcement.", value: privacy.messages, onChange: (value) => savePrivacy({ ...privacy, messages: value }), options: [["everyone", "Everyone"], ["friends", "Friends only"], ["no-one", "No one"]] }), h(ChoiceField, { id: "request-privacy", label: "Who can send me friend requests?", description: "Friends of friends must share a visible accepted friend.", value: privacy.requests, onChange: (value) => savePrivacy({ ...privacy, requests: value }), options: [["everyone", "Everyone"], ["friends-of-friends", "Friends of friends"], ["no-one", "No one"]] })));

  const dndTimezoneOptions = [...new Set([dnd.timezone, deviceTimezone(), "Asia/Kolkata", "Europe/London"].filter(validTimezone))];
  const dndSection = h(
    SettingSection,
    { icon: Moon, eyebrow: "Gentle boundaries", title: "Do Not Disturb" },
    h(
      "div",
      { className: "fs-dnd-status" },
      h(
        "div",
        null,
        h("strong", null, dnd.enabled ? "Do Not Disturb is on" : "Do Not Disturb is off"),
        h("small", { className: "muted" }, dnd.enabled ? "Notifications will be quiet during your schedule." : "Set a quiet rhythm for notification preferences.")
      ),
      h(
        "button",
        {
          className: "fs-switch " + (dnd.enabled ? "on" : ""),
          type: "button",
          role: "switch",
          "aria-checked": dnd.enabled,
          "aria-label": "Do Not Disturb",
          onClick: () => saveDnd({ ...dnd, enabled: !dnd.enabled })
        },
        h("i", null)
      )
    ),
    h(
      "div",
      { className: "fs-dnd-grid" },
      h(
        "div",
        { className: "field" },
        h("label", { htmlFor: "dnd-start" }, "Starts"),
        h("input", { className: "input", id: "dnd-start", type: "time", value: dnd.start, onChange: (event) => saveDnd({ ...dnd, start: event.target.value }) })
      ),
      h(
        "div",
        { className: "field" },
        h("label", { htmlFor: "dnd-end" }, "Ends"),
        h("input", { className: "input", id: "dnd-end", type: "time", value: dnd.end, onChange: (event) => saveDnd({ ...dnd, end: event.target.value }) })
      )
    ),
    h(
      "div",
      { className: "fs-day-picker" },
      h("span", { className: "eyebrow" }, "Applies on"),
      h(
        "div",
        null,
        WEEKDAYS.map(([value, label]) => h(
          "button",
          {
            className: "fs-day-button " + (dnd.days.includes(value) ? "active" : ""),
            type: "button",
            key: value,
            onClick: () => toggleDay(value),
            "aria-pressed": dnd.days.includes(value)
          },
          label
        ))
      )
    ),
    h(
      "div",
      { className: "fs-timezone-row" },
      h(Globe2, { size: 15 }),
      h("label", { htmlFor: "dnd-timezone" }, "Time zone"),
      h(
        "select",
        {
          className: "input",
          id: "dnd-timezone",
          value: dnd.timezone,
          onChange: (event) => saveDnd({ ...dnd, timezone: event.target.value })
        },
        dndTimezoneOptions.map((timezone) => h(
          "option",
          { value: timezone, key: timezone },
          timezone === deviceTimezone()
            ? "Your device (" + timezone + ")"
            : timezone === "Asia/Kolkata"
              ? "Asia / Kolkata"
              : timezone === "Europe/London"
                ? "Europe / London"
                : timezone
        ))
      ),
      h("small", { className: "fs-preview-note" }, "Your schedule is saved with the account settings service.")
    )
  );

  const blockedIds = new Set(blocked.map((person) => String(person.id || person._id)));
  const availableBlockFriends = friends.filter((person) => !blockedIds.has(String(person.id || person._id)) && String(person.id || person._id) !== String(account?.id || account?._id));
  const matchingBlockFriends = availableBlockFriends.filter((person) => person.name.toLowerCase().includes(blockSearch.trim().toLowerCase()));
  const blockFriendResults = friendsLoading ? h(EmptyState, { icon: Users, title: "Loading friends" }, "Finding friends you can block…") : friendsError ? h(EmptyState, { icon: AlertTriangle, title: "Friends could not load", action: h("button", { className: "btn btn-soft", type: "button", onClick: openBlockDialog }, "Try again") }, friendsError) : !availableBlockFriends.length ? h(EmptyState, { icon: Users, title: "No friends to block" }, "You don't have any friends to block yet.") : !matchingBlockFriends.length ? h(EmptyState, { icon: Users, title: "No matching friends" }, "Try a different name.") : h("div", { className: "fs-blocked-list" }, matchingBlockFriends.map((person) => { const selected = String(selectedBlockFriend?.id) === String(person.id); return h("button", { className: "fs-blocked-row", type: "button", key: person.id, onClick: () => setSelectedBlockFriend(person), "aria-pressed": selected, style: { width: "100%", border: 0, textAlign: "left", color: "inherit", font: "inherit", cursor: "pointer", background: selected ? "#FFF5F7" : "transparent" } }, h(Avatar, { name: person.name, src: person.avatarUrl, className: "fs-avatar" }), h("strong", null, person.name), selected && h(Check, { size: 16, color: "#A2646A" })); }));
  const blockedRows = blocked.length ? h("div", { className: "fs-blocked-list" }, blocked.map((person) => {
    const unblock = h("button", { className: "text-link", type: "button", onClick: async () => { const result = await unblockUser(person.id || person._id); if (result.error) return updateNotice(result.error.message); setBlocked((items) => items.filter((item) => (item.id || item._id) !== (person.id || person._id))); updateNotice("User unblocked."); } }, "Unblock");
    return h("div", { className: "fs-blocked-row", key: person.id }, h(UserRound, { size: 17 }), h("strong", null, person.name), unblock);
  })) : h(EmptyState, { icon: Users, title: "No blocked users" }, "Blocked accounts will appear here after account data is connected.");
  const safetySection = h(SettingSection, { icon: Shield, eyebrow: "Safety", title: "Blocked users", action: h("button", { className: "btn btn-soft", type: "button", onClick: openBlockDialog }, "Block a user") }, blockedRows);

  const sessionsSection = h(SettingSection, { icon: Laptop, eyebrow: "Security", title: "Devices and sessions" }, sessions.length ? h("div", { className: "fs-blocked-list" }, sessions.map((session) => h("div", { className: "fs-blocked-row", key: session.id }, h(session.browser === "Safari" ? Smartphone : Monitor, { size: 17 }), h("strong", null, (session.browser || "Browser") + " · " + (session.operatingSystem || "Device")), h("small", { className: "muted" }, session.current ? "Current device" : "Last active " + new Date(session.lastActiveAt).toLocaleString()), !session.current && h("button", { className: "text-link", type: "button", onClick: async () => { const result = await apiRequest("/users/me/sessions/" + session.id, { method: "DELETE" }); if (result.error) return updateNotice(result.error.message); setSessions((items) => items.filter((item) => item.id !== session.id)); updateNotice("Session revoked."); } }, "Revoke")))) : h(EmptyState, { icon: Monitor, title: "No active sessions loaded" }, "Active devices will appear here when the account service returns them."), h("div", { className: "fs-section-actions" }, h("button", { className: "btn btn-plain fs-danger-outline", type: "button", onClick: () => setLogoutAllOpen(true) }, h(LogOut, { size: 15 }), " Log out from all devices")));
  const securitySection = h(SettingSection, { icon: History, eyebrow: "Security", title: "Login activity and history" }, securityEvents.length ? h("div", { className: "fs-blocked-list" }, securityEvents.slice(0, 8).map((event) => h("div", { className: "fs-blocked-row", key: event.id || event._id }, h(History, { size: 17 }), h("strong", null, event.type.replaceAll("_", " ")), h("small", { className: "muted" }, new Date(event.createdAt).toLocaleString())))) : h(EmptyState, { icon: History, title: "No security events loaded" }, "Security history will appear here when account activity is available."), h("small", { className: "fs-preview-note" }, "Events are read from the authenticated security history endpoint."));

  const dataSection = h(SettingSection, { icon: FileJson, eyebrow: "Your data", title: "Data management" }, h("div", { className: "fs-data-row" }, h("div", null, h("span", { className: "fs-json-label" }, h(FileJson, { size: 14 }), " JSON export"), h("strong", null, "Download a copy of your data"), h("p", { className: "muted" }, "Your profile, preferences and account data will be packaged by the export endpoint.")), h("button", { className: "btn btn-soft", type: "button", onClick: async () => { const result = await exportData(); if (result.error) return updateNotice(result.error.message); const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "feeltok-data-export.json"; link.click(); URL.revokeObjectURL(url); updateNotice("Data export downloaded."); } }, h(Download, { size: 15 }), " Download my data")));

  const accountManagement = h(SettingSection, { icon: Lock, eyebrow: "Account management", title: "Leave when you need to", action: h("span", { className: "fs-destructive-label" }, "Destructive actions") }, h("div", { className: "fs-account-danger" }, h("div", null, h("strong", null, "Sign out of FeelTok"), h("p", { className: "muted" }, "End this session on the current device.")), h("button", { className: "btn btn-plain", type: "button", onClick: async () => { const result = await apiRequest("/auth/logout", { method: "POST", body: {} }); if (result.error) return updateNotice(result.error.message); onLogout?.(); go("/auth"); } }, h(LogOut, { size: 15 }), " Log out")), h("div", { className: "fs-account-danger" }, h("div", null, h("strong", null, "Log out from all devices"), h("p", { className: "muted" }, "Terminate every active session, including this one.")), h("button", { className: "btn btn-plain", type: "button", onClick: () => setLogoutAllOpen(true) }, h(LogOut, { size: 15 }), " Review")), h("div", { className: "fs-account-danger" }, h("div", null, h("strong", null, "Deactivate account"), h("p", { className: "muted" }, "Temporarily hide your account; reactivate later by signing in.")), h("button", { className: "btn btn-plain", type: "button", onClick: () => setDeactivateOpen(true) }, "Deactivate")), h("div", { className: "fs-account-danger fs-delete-row" }, h("div", null, h("strong", null, "Delete account"), h("p", { className: "muted" }, "Permanently remove your account after password confirmation.")), h("button", { className: "btn btn-danger", type: "button", onClick: () => setDeleteOpen(true) }, h(Trash2, { size: 15 }), " Delete account")));

  const legalSection = h(SettingSection, { icon: FileJson, eyebrow: "Legal", title: "Terms and privacy" }, h("div", { className: "fs-legal-list" }, h("button", { className: "fs-legal-link", type: "button", onClick: () => setLegalOpen("terms") }, h("span", null, h("strong", null, "Terms of Service"), h("small", { className: "muted" }, "Approved document not published yet")), h(ChevronRight, { size: 16 })), h("button", { className: "fs-legal-link", type: "button", onClick: () => setLegalOpen("privacy") }, h("span", null, h("strong", null, "Privacy Policy"), h("small", { className: "muted" }, "Approved document not published yet")), h(ChevronRight, { size: 16 }))), h("small", { className: "fs-preview-note" }, "Last updated: not available until the approved documents are provided."));

  const aside = h("aside", { className: "fs-settings-aside neu-raised" }, h("span", { className: "fs-aside-orb" }, h(Shield, { size: 23 })), h("span", { className: "eyebrow orange" }, "A softer corner"), h("h2", { className: "serif" }, "You are in control."), h("p", { className: "muted" }, "Your account controls are sent through authenticated requests and only report success after the backend confirms them."), h("div", { className: "fs-aside-list" }, h("span", null, h(Check, { size: 14 }), " Authenticated requests"), h("span", null, h(Check, { size: 14 }), " Keyboard-friendly controls"), h("span", null, h(Check, { size: 14 }), " Explicit account feedback")));

  const emailDialog = emailOpen && h(Dialog, { title: "Change email", onClose: closeEmailDialog }, h("form", { onSubmit: submitEmail }, h("p", { className: "muted" }, "A verification email is required before the address changes."), h("div", { className: "field" }, h("label", { htmlFor: "current-email" }, "Current email address"), h("div", { className: "fs-password-field" }, h("input", { className: "input", id: "current-email", type: "email", value: account?.email || "", readOnly: true, "aria-readonly": "true", style: { background: "rgba(255,245,247,.7)", cursor: "not-allowed" } }), h("span", { className: "fs-password-toggle", "aria-hidden": "true" }, h(Lock, { size: 16 })))), h("div", { className: "field" }, h("label", { htmlFor: "new-email" }, "New email address"), h("input", { className: "input", id: "new-email", type: "email", required: true, value: emailDraft, onChange: (event) => { setEmailDraft(event.target.value); setEmailError(""); }, placeholder: "Enter your new email address" })), h(PasswordField, { id: "email-current-password", label: "Current password", value: emailPassword, visible: emailPasswordVisible, placeholder: "Your current password", onChange: (event) => { setEmailPassword(event.target.value); setEmailError(""); }, onToggle: () => setEmailPasswordVisible((value) => !value) }), emailError && h("small", { className: "fs-error", role: "alert" }, emailError), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: closeEmailDialog, disabled: emailSubmitting }, "Cancel"), h("button", { className: "btn btn-primary", type: "submit", disabled: emailSubmitting }, emailSubmitting ? "Sending…" : "Continue"))));
  const passwordDialog = passwordOpen && h(Dialog, { title: "Change password", onClose: closePasswordDialog }, h("form", { onSubmit: submitPassword }, h("p", { className: "muted" }, "Enter your current password and choose a new one."), h(PasswordField, { id: "settings-current", label: "Current password", value: passwords.current, visible: showPasswords.current, placeholder: "Your current password", onChange: (event) => setPasswords((values) => ({ ...values, current: event.target.value })), onToggle: () => setShowPasswords((values) => ({ ...values, current: !values.current })) }), h(PasswordField, { id: "settings-next", label: "New password", value: passwords.next, visible: showPasswords.next, placeholder: "At least 8 characters", onChange: (event) => setPasswords((values) => ({ ...values, next: event.target.value })), onToggle: () => setShowPasswords((values) => ({ ...values, next: !values.next })) }), h(PasswordField, { id: "settings-confirm", label: "Confirm new password", value: passwords.confirm, visible: showPasswords.confirm, placeholder: "Repeat the new password", onChange: (event) => setPasswords((values) => ({ ...values, confirm: event.target.value })), onToggle: () => setShowPasswords((values) => ({ ...values, confirm: !values.confirm })) }), passwordError && h("small", { className: "fs-error", role: "alert" }, passwordError), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: closePasswordDialog, disabled: passwordSubmitting }, "Cancel"), h("button", { className: "btn btn-primary", type: "submit", disabled: passwordSubmitting }, passwordSubmitting ? "Saving…" : "Continue"))));
  const blockDialog = blockOpen && h(Dialog, { title: "Block a user", onClose: closeBlockDialog }, h("form", { onSubmit: submitBlock }, h("p", { className: "muted" }, "Select a friend you would like to block."), h("div", { className: "field" }, h("label", { htmlFor: "blocked-friend-search" }, "Search friends"), h("input", { className: "input", id: "blocked-friend-search", type: "search", value: blockSearch, onChange: (event) => setBlockSearch(event.target.value), placeholder: "Search by name...", autoComplete: "off" })), blockFriendResults, selectedBlockFriend && h("div", { className: "fs-account-row" }, h(Avatar, { name: selectedBlockFriend.name, src: selectedBlockFriend.avatarUrl, className: "fs-avatar" }), h("div", null, h("small", { className: "muted" }, "Selected friend"), h("strong", null, selectedBlockFriend.name))), selectedBlockFriend && h("p", { className: "muted", role: "status" }, "You are about to block ", h("strong", null, selectedBlockFriend.name), "."), blockError && !friendsLoading && h("small", { className: "fs-error", role: "alert" }, blockError), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: closeBlockDialog, disabled: blockSubmitting }, "Cancel"), h("button", { className: "btn btn-primary", type: "submit", disabled: !selectedBlockFriend || blockSubmitting }, blockSubmitting ? "Blocking…" : "Block user"))));
  const deleteDialog = deleteOpen && h(Dialog, { title: "Delete account?", danger: true, onClose: () => { setDeleteOpen(false); setDeleteError(""); setDeletePassword(""); setDeletePasswordVisible(false); } }, h("form", { onSubmit: submitDelete }, h("div", { className: "fs-danger-copy" }, h(AlertTriangle, { size: 20 }), h("p", null, "This action permanently removes your account after confirmation.")), h(PasswordField, { id: "delete-password", label: "Confirm with your password", value: deletePassword, visible: deletePasswordVisible, placeholder: "Password", onChange: (event) => setDeletePassword(event.target.value), onToggle: () => setDeletePasswordVisible((value) => !value) }), deleteError && h("small", { className: "fs-error", role: "alert" }, deleteError), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: () => { setDeleteOpen(false); setDeletePassword(""); setDeletePasswordVisible(false); }, }, "Keep account"), h("button", { className: "btn btn-danger", type: "submit" }, h(Trash2, { size: 15 }), " Continue"))));
  const deactivateDialog = deactivateOpen && h(Dialog, { title: "Deactivate account?", danger: true, onClose: () => { setDeactivateOpen(false); setDeactivateError(""); setDeactivatePassword(""); setDeactivatePasswordVisible(false); } }, h("form", { onSubmit: submitDeactivate }, h("div", { className: "fs-danger-copy" }, h(AlertTriangle, { size: 20 }), h("p", null, "Deactivation is temporary. Your account will be hidden until you reactivate by signing in again.")), h(PasswordField, { id: "deactivate-password", label: "Confirm with your password", value: deactivatePassword, visible: deactivatePasswordVisible, placeholder: "Password", onChange: (event) => setDeactivatePassword(event.target.value), onToggle: () => setDeactivatePasswordVisible((value) => !value) }), deactivateError && h("small", { className: "fs-error", role: "alert" }, deactivateError), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: () => { setDeactivateOpen(false); setDeactivatePassword(""); setDeactivatePasswordVisible(false); }, }, "Keep account"), h("button", { className: "btn btn-danger", type: "submit" }, "Continue"))));
  const logoutAllDialog = logoutAllOpen && h(Dialog, { title: "Log out from all devices?", danger: true, onClose: () => setLogoutAllOpen(false), eyebrow: "A security decision" }, h("p", null, "This will terminate every active session, including the current device."), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: () => setLogoutAllOpen(false) }, "Keep sessions"), h("button", { className: "btn btn-danger", type: "button", onClick: async () => { const result = await logoutAll(); if (result.error) return updateNotice(result.error.message); setLogoutAllOpen(false); onLogout?.(); go("/auth"); } }, h(LogOut, { size: 15 }), " Continue")));
  const legalDialog = legalOpen && h(Dialog, { title: legalOpen === "terms" ? "Terms of Service" : "Privacy Policy", onClose: () => setLegalOpen(""), eyebrow: "FeelTok legal" }, h("div", { className: "fs-legal-dialog" }, h(FileJson, { size: 24 }), h("h3", { className: "serif" }, "Approved document not available"), h("p", { className: "muted" }, "The approved ", legalOpen === "terms" ? "Terms of Service" : "Privacy Policy", " will be linked here when the team provides the final document."), h("small", { className: "fs-preview-note" }, "Last updated: not available"), h("div", { className: "fs-modal-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: () => setLegalOpen("") }, "Close"))));

  return h("div", { className: "feature-page fs-page settings-page" }, h("div", { className: "fs-page-heading section-heading" }, h("div", null, h("span", { className: "eyebrow orange" }, "Make it feel right"), h("h1", { className: "serif" }, "Settings"), h("p", { className: "muted" }, "Keep your space gentle, private and yours.")), h("div", { className: "fs-heading-actions" }, h("button", { className: "btn btn-soft", type: "button", onClick: () => go("/profile") }, h(UserRound, { size: 16 }), " My profile"))), (backendError || notice) && h("div", { className: "fs-page-notice", role: "status" }, backendError || notice), h("div", { className: "fs-settings-layout" }, h("div", { className: "fs-settings-main" }, accountSection, privacySection, notificationSection, privacyControls, dndSection, safetySection, sessionsSection, securitySection, dataSection, accountManagement, legalSection), aside), emailDialog, passwordDialog, blockDialog, deleteDialog, deactivateDialog, logoutAllDialog, legalDialog);
}

export default SettingsPage;
