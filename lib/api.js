// Deployment can override the API location with a meta tag or a global set
// before this module loads. Otherwise production uses the same origin and
// local development talks to the separate backend port.
const configuredApiBase = globalThis.__FEELTOK_API_BASE__ ||
  (typeof document !== "undefined" ? document.querySelector('meta[name="feeltok-api-base"]')?.getAttribute("content") : "") ||
  (typeof location !== "undefined" && !["localhost", "127.0.0.1", "::1"].includes(location.hostname) ? location.origin + "/api" : "http://localhost:4000/api");
const API_BASE = configuredApiBase;
let csrfToken;

const API_ERROR_MESSAGES = {
  NETWORK_ERROR: "Unable to connect to the server.",
  DATABASE_UNAVAILABLE: "The database is currently unavailable. Please try again later.",
  AUTH_REQUIRED: "Please sign in to access your account.",
  SESSION_EXPIRED: "Your session has expired. Please sign in again.",
  SESSION_REVOKED: "Your session has expired. Please sign in again.",
  AUTH_INVALID: "Your session has expired. Please sign in again."
};

function clientErrorMessage(error, status) {
  if (error?.code && API_ERROR_MESSAGES[error.code]) return API_ERROR_MESSAGES[error.code];
  if (status === 503 && error?.code === "DATABASE_UNAVAILABLE") return API_ERROR_MESSAGES.DATABASE_UNAVAILABLE;
  return error?.message || "Something went wrong.";
}

function apiErrorMessage(result) {
  return clientErrorMessage(result?.error, result?.status);
}

function apiUrl(path) {
  return API_BASE.replace(/\/$/, "") + path;
}

function assetUrl(value) {
  if (!value || /^https?:\/\//.test(value) || value.startsWith("blob:")) return value || "";
  return API_BASE.replace(/\/api\/?$/, "") + (value.startsWith("/") ? value : "/" + value);
}

async function readBody(response) {
  const text = await response.text();
  if (!text) return {};
  try { return JSON.parse(text); } catch { return { error: { message: text } }; }
}

async function ensureCsrf() {
  if (csrfToken) return csrfToken;
  const response = await fetch(apiUrl("/auth/csrf"), { credentials: "include" });
  const body = await readBody(response);
  if (!response.ok) throw new Error(body.error?.message || "Unable to initialise security protection.");
  csrfToken = body.data?.token;
  return csrfToken;
}

async function apiRequest(path, init = {}) {
  const method = (init.method || "GET").toUpperCase();
  const headers = { ...(init.headers || {}) };
  let body = init.body;
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    if (typeof body !== "string") body = JSON.stringify(body);
  }
  const mutating = method !== "GET" && method !== "HEAD" && method !== "OPTIONS";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      if (mutating) headers["X-CSRF-Token"] = await ensureCsrf();
      const response = await fetch(apiUrl(path), { ...init, method, body, headers, credentials: "include" });
      const payload = await readBody(response);
      if (!response.ok) {
        const error = payload.error || { code: "REQUEST_FAILED" };
        // The server rotates the CSRF token on login/logout. Discard the cached
        // token and retry the write once with a fresh one.
        if (response.status === 403 && error.code === "CSRF_INVALID" && attempt === 0) {
          csrfToken = undefined;
          continue;
        }
        return { error: { ...error, message: clientErrorMessage(error, response.status) }, status: response.status };
      }
      return { data: payload.data, status: response.status };
    } catch (error) {
      return { error: { code: "NETWORK_ERROR", message: API_ERROR_MESSAGES.NETWORK_ERROR }, status: 0 };
    }
  }
  return { error: { code: "CSRF_INVALID", message: "Your session security token expired. Please try again." }, status: 403 };
}

async function getAuthenticatedUserResult() { return apiRequest("/auth/me"); }
async function getAuthenticatedUser() { const result = await apiRequest("/auth/me"); return result.data?.user || null; }
async function getProfileResult() { return apiRequest("/users/me"); }
async function getProfile() { const result = await apiRequest("/users/me"); return result.data?.user || null; }
async function updateProfileResult(input) { return apiRequest("/users/me", { method: "PATCH", body: input }); }
async function updateProfile(input) { const result = await apiRequest("/users/me", { method: "PATCH", body: input }); return result.data?.user || null; }

async function uploadAssetResult(file, purpose) {
  const form = new FormData();
  form.append("file", file);
  if (purpose) form.append("purpose", purpose);
  return apiRequest("/uploads/image", { method: "POST", body: form });
}
async function uploadAsset(file, purpose) {
  const result = await uploadAssetResult(file, purpose);
  return result.data || null;
}
async function uploadAttachment(file, purpose) {
  const form = new FormData();
  form.append("file", file);
  form.append("purpose", purpose);
  return apiRequest("/uploads/attachment", { method: "POST", body: form });
}

async function getActivityStatsResult(options = {}) { const query = new URLSearchParams(options); return apiRequest("/activities/stats" + (query.toString() ? "?" + query : "")); }
async function getDailyMoodResult(timezone) { return apiRequest("/moods/today?timezone=" + encodeURIComponent(timezone || "UTC")); }
async function setDailyMood(mood, timezone) { return apiRequest("/moods/today", { method: "PUT", body: { mood, timezone: timezone || "UTC" } }); }
async function skipDailyMood(timezone) { return apiRequest("/moods/today/skip", { method: "POST", body: { timezone: timezone || "UTC" } }); }
async function getActivityStats(options = {}) { const query = new URLSearchParams(options); const result = await apiRequest("/activities/stats" + (query.toString() ? "?" + query : "")); return result.data || null; }
async function getMindfulnessSessionsResult() { return apiRequest("/mindfulness/sessions"); }
async function startMindfulnessSession(activity) { return apiRequest("/mindfulness/sessions/start", { method: "POST", body: { activity } }); }
async function completeMindfulnessSession(sessionId) { return apiRequest(`/mindfulness/sessions/${encodeURIComponent(sessionId)}/complete`, { method: "POST", body: {} }); }
async function abandonMindfulnessSession(sessionId) { return apiRequest(`/mindfulness/sessions/${encodeURIComponent(sessionId)}/abandon`, { method: "POST", body: {} }); }
async function getFriendsResult(search = "") { const result = await apiRequest("/users/me/friends" + (search ? "?search=" + encodeURIComponent(search) : "")); if (!result.error) result.data = { ...(result.data || {}), friends: (result.data?.friends || []).map((user) => ({ ...user, _id: user._id || user.id, id: user.id || user._id })) }; return result; }
async function getFriends(search = "") { const result = await getFriendsResult(search); return result.data?.friends || []; }
async function searchUsersResult(query) { return apiRequest("/users/search?query=" + encodeURIComponent(query || "")); }
async function getUserProfileResult(id) { return apiRequest("/users/" + encodeURIComponent(id)); }
async function sendFriendRequest(userId) { return apiRequest("/users/me/friend-requests", { method: "POST", body: { userId } }); }
async function removeFriend(id) { return apiRequest("/users/me/friends/" + encodeURIComponent(id), { method: "DELETE" }); }

async function getNotifications(options = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) if (value !== undefined && value !== null && value !== "") query.set(key, value);
  const result = await apiRequest("/notifications" + (query.toString() ? "?" + query : ""));
  return result.data || null;
}
async function getNotificationsResult(options = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) if (value !== undefined && value !== null && value !== "") query.set(key, value);
  return apiRequest("/notifications" + (query.toString() ? "?" + query : ""));
}
async function getUnreadCountResult() { return apiRequest("/notifications/unread-count"); }
async function getUnreadCount() { const result = await apiRequest("/notifications/unread-count"); return result.data?.count ?? null; }
async function updateNotification(id, action) { return apiRequest("/notifications/" + encodeURIComponent(id) + "/" + (action === "read" ? "read" : "unread"), { method: "PATCH" }); }
async function deleteNotification(id) { return apiRequest("/notifications/" + encodeURIComponent(id), { method: "DELETE" }); }
async function restoreNotification(id) { return apiRequest("/notifications/" + encodeURIComponent(id) + "/restore", { method: "POST", body: {} }); }
async function bulkNotifications(ids, action) { return apiRequest("/notifications/bulk", { method: "POST", body: { ids, action } }); }
async function clearNotifications() { return apiRequest("/notifications", { method: "DELETE" }); }
async function updateNotificationPreferences(preferences) { return apiRequest("/users/me/notification-preferences", { method: "PATCH", body: preferences }); }
async function updatePrivacy(privacy) { return apiRequest("/users/me/privacy", { method: "PATCH", body: privacy }); }
async function updateDnd(dnd) { return apiRequest("/users/me/dnd", { method: "PATCH", body: dnd }); }
async function getSessionsResult() { return apiRequest("/users/me/sessions"); }
async function getSessions() { const result = await apiRequest("/users/me/sessions"); return result.data || []; }
async function revokeSession(id) { return apiRequest("/users/me/sessions/" + encodeURIComponent(id), { method: "DELETE" }); }
async function logoutAll() { return apiRequest("/auth/logout-all", { method: "POST", body: {} }); }
async function getSecurityEvents() { const result = await apiRequest("/users/me/security-events"); return result.data || []; }
async function getSecurityEventsResult() { return apiRequest("/users/me/security-events"); }
async function getBlockedUsersResult() { return apiRequest("/users/me/blocked"); }
async function getBlockedUsers() { const result = await apiRequest("/users/me/blocked"); return result.data?.users || []; }
async function blockUser(id) { return apiRequest("/users/me/blocked/" + encodeURIComponent(id), { method: "POST", body: {} }); }
async function unblockUser(id) { return apiRequest("/users/me/blocked/" + encodeURIComponent(id), { method: "DELETE" }); }
async function exportData() { return apiRequest("/users/me/data-export"); }
async function changePassword(currentPassword, newPassword) { return apiRequest("/users/me/password", { method: "POST", body: { currentPassword, newPassword } }); }
async function deactivateAccount(password) { return apiRequest("/users/me/deactivate", { method: "POST", body: { password } }); }
async function deleteAccount(password) { return apiRequest("/users/me", { method: "DELETE", body: { password } }); }
async function muteNotifications(duration) { return apiRequest("/notifications/mute", { method: "POST", body: { duration } }); }
async function unmuteNotifications() { return apiRequest("/notifications/unmute", { method: "POST", body: {} }); }

async function getActivities(options = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) if (value !== undefined && value !== null && value !== "") query.set(key, value);
  const result = await apiRequest("/activities" + (query.toString() ? "?" + query : ""));
  return result.data?.items || [];
}
async function getActivitiesResult(options = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) if (value !== undefined && value !== null && value !== "") query.set(key, value);
  return apiRequest("/activities" + (query.toString() ? "?" + query : ""));
}
async function getAdminOverview(range = "30d") {
  return apiRequest("/admin/overview?range=" + encodeURIComponent(range));
}
async function getAdminActivities(options = {}) {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(options)) if (v !== undefined && v !== null && v !== "") query.set(k, String(v));
  return apiRequest("/admin/activities" + (query.toString() ? "?" + query : ""));
}
async function getAdminUsers(options = {}) {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(options)) if (v !== undefined && v !== null && v !== "") query.set(k, String(v));
  return apiRequest("/admin/users" + (query.toString() ? "?" + query : ""));
}
async function sendFeeling(input) { return apiRequest("/activities", { method: "POST", body: input }); }
async function getInvitesResult() { return apiRequest("/invites"); }
async function getInvites() { const result = await getInvitesResult(); return result.data || null; }
async function createInviteResult(input = {}) { return apiRequest("/invites", { method: "POST", body: input }); }
async function createInvite(input = {}) { const result = await createInviteResult(input); return result.data || null; }
async function getInviteQrResult(id) { return apiRequest("/invites/" + encodeURIComponent(id) + "/qr"); }

async function getUser() { return (await getAuthenticatedUser()) || null; }

async function acknowledgeActivity(id) { return apiRequest(`/activities/${encodeURIComponent(id)}/acknowledge`, { method: "POST", body: {} }); }
async function reciprocateActivity(id, input = {}) { return apiRequest(`/activities/${encodeURIComponent(id)}/reciprocate`, { method: "POST", body: input }); }
async function updateActivity(id, input) { return apiRequest(`/activities/${encodeURIComponent(id)}`, { method: "PATCH", body: input }); }
async function deleteActivity(id) { return apiRequest(`/activities/${encodeURIComponent(id)}`, { method: "DELETE" }); }
async function toggleActivitySaved(id) { return apiRequest(`/activities/${encodeURIComponent(id)}/save`, { method: "POST", body: {} }); }
async function getChatsResult(options = {}) { const query = new URLSearchParams(options); return apiRequest("/chats" + (query.toString() ? `?${query}` : "")); }
async function createChat(input) { return apiRequest("/chats", { method: "POST", body: input }); }
async function getChatMessages(id, options = {}) { const query = new URLSearchParams(options); return apiRequest(`/chats/${encodeURIComponent(id)}/messages${query.toString() ? `?${query}` : ""}`); }
async function sendChatMessage(id, input) { return apiRequest(`/chats/${encodeURIComponent(id)}/messages`, { method: "POST", body: input }); }
async function markChatRead(id, messageIds) { return apiRequest(`/chats/${encodeURIComponent(id)}/read`, { method: "POST", body: { messageIds } }); }
async function updateChatSettings(id, input) { return apiRequest(`/chats/${encodeURIComponent(id)}/settings`, { method: "PATCH", body: input }); }
async function leaveChat(id) { return apiRequest(`/chats/${encodeURIComponent(id)}/leave`, { method: "POST", body: {} }); }
async function updateGroupChat(id, input) { return apiRequest(`/chats/${encodeURIComponent(id)}`, { method: "PATCH", body: input }); }
async function addGroupMember(id, userId) { return apiRequest(`/chats/${encodeURIComponent(id)}/members`, { method: "POST", body: { userId } }); }
async function removeGroupMember(id, userId) { return apiRequest(`/chats/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`, { method: "DELETE" }); }
async function addGroupAdmin(id, userId) { return apiRequest(`/chats/${encodeURIComponent(id)}/admins/${encodeURIComponent(userId)}`, { method: "POST", body: {} }); }
async function removeGroupAdmin(id, userId) { return apiRequest(`/chats/${encodeURIComponent(id)}/admins/${encodeURIComponent(userId)}`, { method: "DELETE" }); }
async function transferGroupOwnership(id, userId) { return apiRequest(`/chats/${encodeURIComponent(id)}/owner`, { method: "POST", body: { userId } }); }
async function updateChatMessage(chatId, messageId, body) { return apiRequest(`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}`, { method: "PATCH", body: { body } }); }
async function deleteChatMessage(chatId, messageId) { return apiRequest(`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}`, { method: "DELETE" }); }
async function pinChatMessage(chatId, messageId) { return apiRequest(`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/pin`, { method: "POST", body: {} }); }
async function unpinChatMessage(chatId, messageId) { return apiRequest(`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/pin`, { method: "DELETE" }); }
async function reactToChatMessage(chatId, messageId, emoji) { return apiRequest(`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/reactions`, { method: "POST", body: { emoji } }); }
async function forwardChatMessage(chatId, messageId, targetChatId) { return apiRequest(`/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}/forward`, { method: "POST", body: { clientId: crypto.randomUUID(), targetChatId } }); }


async function getStoriesResult(options = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) if (value !== undefined && value !== null && value !== "") query.set(key, value);
  return apiRequest("/stories" + (query.toString() ? "?" + query : ""));
}
async function getStoryResult(slug) { return apiRequest("/stories/" + encodeURIComponent(slug)); }
async function getMyStoriesResult(options = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) if (value !== undefined && value !== null && value !== "") query.set(key, value);
  return apiRequest("/stories/mine" + (query.toString() ? "?" + query : ""));
}
async function createMyStory(input) { return apiRequest("/stories/mine", { method: "POST", body: input }); }
async function updateMyStory(id, input) { return apiRequest(`/stories/mine/${encodeURIComponent(id)}`, { method: "PATCH", body: input }); }
async function publishMyStory(id) { return apiRequest(`/stories/mine/${encodeURIComponent(id)}/publish`, { method: "POST", body: {} }); }
async function deleteMyStory(id) { return apiRequest(`/stories/mine/${encodeURIComponent(id)}`, { method: "DELETE" }); }
async function getSavedStoriesResult(options = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) if (value !== undefined && value !== null && value !== "") query.set(key, value);
  return apiRequest("/stories/saved" + (query.toString() ? "?" + query : ""));
}
async function toggleStorySaved(id) { return apiRequest(`/stories/${encodeURIComponent(id)}/save`, { method: "POST", body: {} }); }


const API_ENDPOINTS = ["POST /api/auth/register", "POST /api/auth/login", "POST /api/auth/logout", "POST /api/auth/forgot-password", "POST /api/auth/reset-password", "GET /api/users/me", "GET /api/users/:id", "GET /api/users/search", "POST /api/users/me/friend-requests", "PATCH /api/users/me", "DELETE /api/users/me", "GET /api/users/me/data-export", "GET|PUT /api/moods/today", "POST /api/moods/today/skip", "GET /api/mindfulness/sessions", "POST /api/mindfulness/sessions/start", "POST /api/mindfulness/sessions/:id/complete", "POST /api/mindfulness/sessions/:id/abandon", "GET|POST /api/activities", "GET /api/activities/stats", "GET /api/activities/:id", "PATCH|DELETE /api/activities/:id", "POST /api/activities/:id/acknowledge", "POST /api/activities/:id/save", "POST /api/activities/:id/reciprocate", "GET /api/stories", "GET /api/stories/featured", "GET /api/stories/:slug", "GET|POST /api/stories/mine", "PATCH|DELETE /api/stories/mine/:id", "POST /api/stories/mine/:id/publish", "GET /api/stories/saved", "POST /api/stories/:id/save", "GET|POST /api/invites", "GET /api/invites/:id", "GET /api/invites/:id/qr", "GET|PATCH|POST|DELETE /api/notifications", "PATCH /api/notifications/preferences", "GET|POST /api/chats", "PATCH /api/chats/:id", "POST /api/chats/:id/members", "DELETE /api/chats/:id/members/:userId", "POST|DELETE /api/chats/:id/admins/:userId", "POST /api/chats/:id/owner", "PATCH /api/chats/:id/settings", "GET /api/chats/:id/messages", "POST /api/chats/:id/messages", "PATCH|DELETE /api/chats/:id/messages/:messageId", "POST|DELETE /api/chats/:id/messages/:messageId/pin", "POST /api/chats/:id/messages/:messageId/reactions", "POST /api/chats/:id/messages/:messageId/forward", "POST /api/chats/:id/read", "POST /api/chats/:id/leave", "POST /api/uploads/attachment"];

export {
  API_ENDPOINTS, createMyStory, deleteMyStory, getMyStoriesResult, getSavedStoriesResult, getStoriesResult, getStoryResult, publishMyStory, toggleStorySaved, updateMyStory, acknowledgeActivity, abandonMindfulnessSession, addGroupAdmin, addGroupMember, toggleActivitySaved, apiErrorMessage, apiRequest, assetUrl, blockUser, bulkNotifications, changePassword, clearNotifications, completeMindfulnessSession, createChat, createInvite, createInviteResult, deactivateAccount, deleteAccount, deleteActivity, deleteChatMessage, deleteNotification, exportData, forwardChatMessage, getActivities, getActivitiesResult, getActivityStats, getActivityStatsResult, getAdminActivities, getAdminOverview, getAdminUsers, getAuthenticatedUser, getAuthenticatedUserResult, getBlockedUsers, getBlockedUsersResult, getChatMessages, getChatsResult, getDailyMoodResult, getFriends, getFriendsResult, getInviteQrResult, getInvites, getInvitesResult, getMindfulnessSessionsResult, getNotifications, getNotificationsResult, getProfile, getProfileResult, getSecurityEvents, getSecurityEventsResult, getSessions, getSessionsResult, getUnreadCount, getUnreadCountResult, getUser, getUserProfileResult, leaveChat, logoutAll, markChatRead, muteNotifications, pinChatMessage, reactToChatMessage, reciprocateActivity, removeFriend, removeGroupAdmin, removeGroupMember, restoreNotification, revokeSession, searchUsersResult, sendChatMessage, sendFeeling, sendFriendRequest, setDailyMood, skipDailyMood, startMindfulnessSession, transferGroupOwnership, unblockUser, unmuteNotifications, unpinChatMessage, updateActivity, updateChatMessage, updateChatSettings, updateGroupChat, updateDnd, updateNotification, updateNotificationPreferences, updatePrivacy, updateProfile, updateProfileResult, uploadAsset, uploadAssetResult, uploadAttachment
};
