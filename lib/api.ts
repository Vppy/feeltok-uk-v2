const mockUser = { id: "u_maya", name: "Maya Chen", email: "maya@example.com", story: "I believe the best conversations happen over something warm.", roles: ["Friend", "Daughter"], emotionIndex: 74 };
async function request(path, init) {
  if (globalThis.__FEELTOK_USE_API__) {
    const res = await fetch("/api" + path, { ...init, credentials: "include", headers: { "Content-Type": "application/json", ...init?.headers || {} } });
    const body = await res.json();
    return res.ok ? { data: body } : { error: { message: body.message || "Something went wrong", code: body.code } };
  }
  return { data: void 0 };
}
async function getUser() {
  if (globalThis.__FEELTOK_USE_API__) {
    const r = await request("/users/me");
    if (r.data) return r.data;
  }
  return mockUser;
}
async function getActivities() {
  if (globalThis.__FEELTOK_USE_API__) {
    const r = await request("/activities");
    if (r.data) return r.data;
  }
  return [];
}
async function sendFeeling(input) {
  if (globalThis.__FEELTOK_USE_API__) await request("/activities", { method: "POST", body: JSON.stringify(input) });
}
async function getInvites() {
  if (globalThis.__FEELTOK_USE_API__) {
    const r = await request("/invites");
    if (r.data) return r.data;
  }
  return [{ id: "i1", code: "FEEL-5N2P", status: "pending", createdAt: "2025-05-18" }];
}
async function createInvite() {
  if (globalThis.__FEELTOK_USE_API__) {
    const r = await request("/invites", { method: "POST" });
    if (r.data) return r.data;
  }
  return { id: crypto.randomUUID(), code: "FEEL-" + Math.random().toString(36).slice(2, 6).toUpperCase(), status: "pending", createdAt: (/* @__PURE__ */ new Date()).toISOString() };
}
const API_ENDPOINTS = ["POST /api/auth/register", "POST /api/auth/login", "POST /api/auth/logout", "POST /api/auth/forgot-password", "POST /api/auth/reset-password", "GET /api/users/me", "PATCH /api/users/me", "DELETE /api/users/me", "GET /api/users/me/data-export", "GET|POST /api/activities", "GET /api/activities/:id", "POST /api/activities/:id/acknowledge", "POST /api/activities/:id/reciprocate", "GET|POST /api/invites", "GET /api/invites/:id", "GET|POST /api/notifications", "PATCH /api/notifications/preferences", "GET|POST /api/chats", "GET|POST /api/chats/:id/messages"];
export {
  API_ENDPOINTS,
  createInvite,
  getActivities,
  getInvites,
  getUser,
  sendFeeling
};
