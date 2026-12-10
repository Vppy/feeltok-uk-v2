const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { createApp } = require("../app");

async function withServer(run) {
  const server = http.createServer(createApp());
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try { return await run(`http://127.0.0.1:${address.port}`); } finally { await new Promise((resolve) => server.close(resolve)); }
}

test("health and readiness endpoints report the no-Mongo startup state", async () => {
  await withServer(async (base) => {
    const health = await fetch(base + "/healthz");
    assert.equal(health.status, 200);
    assert.match(health.headers.get("x-request-id") || "", /^[A-Za-z0-9._-]{1,80}$/);
    assert.equal((await health.json()).ok, true);
    const correlated = await fetch(base + "/healthz", { headers: { "x-request-id": "qa-health-1" } });
    assert.equal(correlated.headers.get("x-request-id"), "qa-health-1");
    const ready = await fetch(base + "/readyz");
    assert.equal(ready.status, 503);
    assert.equal((await ready.json()).database.state, "disconnected");
  });
});

test("CSRF is issued for the browser and required for mutation requests", async () => {
  await withServer(async (base) => {
    const csrf = await fetch(base + "/api/auth/csrf");
    assert.equal(csrf.status, 200);
    const token = (await csrf.json()).data.token;
    const cookie = csrf.headers.get("set-cookie").split(";")[0];
    const blocked = await fetch(base + "/api/auth/logout", { method: "POST", headers: { cookie, "content-type": "application/json" }, body: "{}" });
    assert.equal(blocked.status, 403);
    const stillBlockedWithoutDb = await fetch(base + "/api/auth/logout", { method: "POST", headers: { cookie, "x-csrf-token": token, "content-type": "application/json" }, body: "{}" });
    assert.equal(stillBlockedWithoutDb.status, 503);
  });
});

test("database-backed routes fail explicitly instead of returning mock data", async () => {
  await withServer(async (base) => {
    for (const path of ["/api/users/me", "/api/users/search?query=al", "/api/moods/today", "/api/mindfulness/sessions", "/api/invites", "/api/activities", "/api/activities/stats", "/api/chats", "/api/chats/000000000000000000000000/messages/000000000000000000000000/pin"]) {
      const response = await fetch(base + path);
      assert.equal(response.status, 503, path + " should require MongoDB");
      assert.equal((await response.json()).error.code, "DATABASE_UNAVAILABLE", path + " should not return mock data");
    }
  });
});
