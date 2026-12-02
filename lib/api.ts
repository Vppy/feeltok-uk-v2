const mockUser = { id: "u_maya", name: "Maya Chen", email: "maya@example.com", story: "I believe the best conversations happen over something warm.", roles: ["Friend", "Daughter", "superadmin"], emotionIndex: 74 };

const API_BASE = globalThis.__FEELTOK_API_BASE__ || "http://localhost:4000/api";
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
  try {
    if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") headers["X-CSRF-Token"] = await ensureCsrf();
    if (body && !(body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      if (typeof body !== "string") body = JSON.stringify(body);
    }
    const response = await fetch(apiUrl(path), { ...init, method, body, headers, credentials: "include" });
    const payload = await readBody(response);
    if (!response.ok) {
      const error = payload.error || { code: "REQUEST_FAILED" };
      return { error: { ...error, message: clientErrorMessage(error, response.status) }, status: response.status };
    }
    return { data: payload.data, status: response.status };
  } catch (error) {
    return { error: { code: "NETWORK_ERROR", message: API_ERROR_MESSAGES.NETWORK_ERROR }, status: 0 };
  }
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

async function getActivityStatsResult() { return apiRequest("/activities/stats"); }
async function getActivityStats() { const result = await apiRequest("/activities/stats"); return result.data || null; }
async function getFriendsResult(search = "") { return apiRequest("/users/me/friends" + (search ? "?search=" + encodeURIComponent(search) : "")); }
async function getFriends(search = "") { const result = await apiRequest("/users/me/friends" + (search ? "?search=" + encodeURIComponent(search) : "")); return result.data?.friends || []; }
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
  const query = new URLSearchParams(options);
  const result = await apiRequest("/activities" + (query.toString() ? "?" + query : ""));
  return result.data?.items || [];
}
async function getActivitiesResult(options = {}) {
  const query = new URLSearchParams(options);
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
async function sendFeeling(input) { if (globalThis.__FEELTOK_USE_API__) return apiRequest("/activities", { method: "POST", body: input }); return { data: input }; }
async function getInvites() { if (globalThis.__FEELTOK_USE_API__) { const result = await apiRequest("/invites"); return result.data || []; } return [{ id: "i1", code: "FEEL-5N2P", status: "pending", createdAt: "2025-05-18" }]; }
async function createInvite(input = {}) { if (globalThis.__FEELTOK_USE_API__) { const result = await apiRequest("/invites", { method: "POST", body: input }); return result.data || null; } return { id: crypto.randomUUID(), code: "FEEL-" + Math.random().toString(36).slice(2, 6).toUpperCase(), status: "pending", createdAt: new Date().toISOString() }; }

// The legacy dashboard/timeline preview remains available until those pages are migrated.
async function getUser() { if (globalThis.__FEELTOK_USE_API__) return (await getAuthenticatedUser()) || mockUser; return mockUser; }

const API_ENDPOINTS = ["POST /api/auth/register", "POST /api/auth/login", "POST /api/auth/logout", "POST /api/auth/forgot-password", "POST /api/auth/reset-password", "GET /api/users/me", "PATCH /api/users/me", "DELETE /api/users/me", "GET /api/users/me/data-export", "GET|POST /api/activities", "GET /api/activities/:id", "POST /api/activities/:id/acknowledge", "POST /api/activities/:id/reciprocate", "GET|POST /api/invites", "GET /api/invites/:id", "GET|PATCH|POST|DELETE /api/notifications", "PATCH /api/notifications/preferences", "GET|POST /api/chats", "GET|POST /api/chats/:id/messages"];

export {
  API_ENDPOINTS, apiErrorMessage, apiRequest, assetUrl, blockUser, bulkNotifications, changePassword, clearNotifications, createInvite, deactivateAccount, deleteAccount, deleteNotification, exportData, getActivities, getActivitiesResult, getActivityStats, getActivityStatsResult, getAdminActivities, getAdminOverview, getAdminUsers, getAuthenticatedUser, getAuthenticatedUserResult, getBlockedUsers, getBlockedUsersResult, getFriends, getFriendsResult, getInvites, getNotifications, getNotificationsResult, getProfile, getProfileResult, getSecurityEvents, getSecurityEventsResult, getSessions, getSessionsResult, getUnreadCount, getUnreadCountResult, getUser, logoutAll, muteNotifications, removeFriend, restoreNotification, revokeSession, sendFeeling, unblockUser, unmuteNotifications, updateDnd, updateNotification, updateNotificationPreferences, updatePrivacy, updateProfile, updateProfileResult, uploadAsset, uploadAssetResult
};
