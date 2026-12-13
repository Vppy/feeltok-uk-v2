# What Was Fixed — FeelTok UK v2

**Branch:** `imp-fix` (based on `origin/main`, pushed to `origin/imp-fix`)
**Date:** 10 December 2026
**Reference report:** `FeelTok UK v2 Issues and Improvements.md` — this file is intentionally left **untracked** and is not part of any commit.

This document records what was fixed, what is only partially fixed, and what remains open. Every item keeps the original report ID so it can be traced back.

---

## Summary

| Area | Addressed | Partial / Remaining |
|---|---|---|
| Security (SEC-1…SEC-10) | 10 | 0 |
| Privacy (PRV-1…PRV-8) | 8 | 0 |
| Functional bugs (BUG-1…BUG-11) | 10 | 1 (plus one behaviour intentionally unchanged) |
| Performance (PERF-1…PERF-6) | 5 | 1 |
| Frontend (FE-1…FE-7) | 3 | 4 |
| Testing and quality (TEST-1, TEST-2) | 1 | 1 |
| Operations (OPS-1…OPS-6) | 6 | 1 action owned by the team |

**Verification at the end of the branch**

- `npm test` → **39/39 passing**
- `npm run lint` → **clean**
- `npm audit --omit=dev` → **0 vulnerabilities**
- Backend smoke test (start server, hit health/auth endpoints) → **OK**
- Static server now rejects dotfiles and paths outside the allowlisted web root

---

## 1. Security and authentication

| ID | Status | What changed |
|---|---|---|
| **SEC-1** | ✅ Fixed | The static server no longer serves the repository root. It uses an explicit allowlist (`index.html`, `app.jsx`, `styles.css`, `components/`, `lib/`, `styles/`, and the app route folders), blocks dotfiles and traversal, and returns 404 for `.env`, `.git`, `backend/`, `node_modules/`, etc. Covered by `backend/test/static-server.test.js`. |
| **SEC-2** | ✅ Fixed | Friend-request responses now require `status: "pending"` and `requestedBy != current user` in a single filtered `findOneAndUpdate`, so old notifications cannot revive a declined or removed friendship. |
| **SEC-3** | ✅ Fixed | Sockets are tracked in per-user and per-session rooms. Logout, logout-all, password change, deactivation and account deletion call `disconnectSessions`/`disconnectUser`; the session is also re-checked while connected. New helper: `backend/services/socket-sessions.js`. |
| **SEC-4** | ✅ Fixed | Socket events use a per-socket token-bucket rate limiter (send, typing, presence, read, join/leave), with array-size caps and ObjectId validation. New helper: `backend/services/socket-security.js`. |
| **SEC-5** | ✅ Fixed | `message:read` now validates the payload and emits **only the IDs actually updated**, scoped to the chat and filtered against blocked users. |
| **SEC-6** | ✅ Fixed | Login always compares against a dummy bcrypt hash when the account does not exist, and per-account lockout/back-off is implemented in `backend/services/login-throttle.js`. |
| **SEC-7** | ✅ Fixed | Password change, email change, deactivate and account deletion now use the strict sensitive-action limiter keyed by the authenticated user, not just the global IP limiter. |
| **SEC-8** | ✅ Fixed | Socket.IO upgrades run through `allowRequest`, which checks the `Origin` header against the configured frontend origins (`backend/services/socket-origin.js`). |
| **SEC-9** | ✅ Fixed | The API client retries a write once on `CSRF_INVALID` with a fresh token, and the CSRF cookie is rotated on login, logout and auth-state changes. |
| **SEC-10** | ✅ Fixed | User search is rate-limited per user, requires 3+ characters, and profile lookup returns a uniform 404 for private, blocked or missing users. |

---

## 2. Privacy and data protection

| ID | Status | What changed |
|---|---|---|
| **PRV-1** | ✅ Fixed | Account deletion now anonymises the email, scrubs personal fields, tombstones authored messages/feelings, removes images, and runs through a tracked cleanup workflow (`backend/services/account-deletion.js`, `account-deletion-image-cleanup.js`). The email is released for reuse. |
| **PRV-2** | ✅ Fixed | Leaving, being removed from, or being blocked in a group removes the socket from the chat room (`removeUserFromChatRoom`), so departed members stop receiving messages. |
| **PRV-3** | ✅ Fixed | Export now streams, includes only the user's own message bodies (not other people's), excludes other users' read receipts, and adds daily moods, mindfulness sessions, blocked users, invites, chats, friendships, notifications and security events (`backend/services/export.js`). |
| **PRV-4** | ✅ Fixed | Group messaging now enforces blocks in both directions, respects profile visibility for member names/avatars, and no longer treats every group as automatically allowed. |
| **PRV-5** | ✅ Fixed | "Friends of friends" now computes real mutual friends instead of checking whether the two users are already friends. Used by both friend requests and relationship payloads. |
| **PRV-6** | ✅ Fixed | "Who can send feelings: everyone" is now honoured; the recipient policy is evaluated through the shared privacy helper instead of forcing an accepted friendship. |
| **PRV-7** | ✅ Fixed | Feelings have an edit window, edits are marked and notified, deletes are soft deletes with a visible tombstone, and block checks are applied. |
| **PRV-8** | ✅ Fixed | Blocking ends an accepted friendship, and `/me/friends` filters out blocked users in both directions. |

---

## 3. Functional bugs and unfinished features

| ID | Status | What changed |
|---|---|---|
| **BUG-1** | ✅ Fixed | Notifications use a per-message `dedupeKey` with a partial unique index. Repeated messages no longer collapse into a permanently-read notification; read state, body and time are refreshed correctly. |
| **BUG-2** | ✅ Fixed | The settings UI sends the real IANA timezone from `Intl.DateTimeFormat().resolvedOptions().timeZone`; the server validates it and rejects the literal `"browser"`. |
| **BUG-3** | ✅ Fixed | Invites are wired end to end: codes are validated, single-use status is tracked, and registration consumes a valid invite (with email matching when the invite is addressed). |
| **BUG-4** | ✅ Fixed | Password reset and email-change verification are real email flows using Nodemailer (`SMTP_URL`). The frontend has reset/verify screens in the existing auth flow. No fake success responses. |
| **BUG-5** | ✅ Fixed | Chat sending is centralised in `backend/services/chat-messages.js`; the socket path and REST path share payload, block filtering, delivery and conversation-update logic. The unused duplicate path was removed. |
| **BUG-6** | ✅ Fixed | Direct chats use a sorted `pairKey` with a unique sparse index plus duplicate-key race handling, so simultaneous requests cannot create two direct chats. |
| **BUG-7** | ✅ Fixed | Acknowledgement notifications now use their own `feelings` preference instead of the `reactions` switch. |
| **BUG-8** | ✅ Fixed | `deliveredAt` is set when the recipient has an online user socket (or is in the chat), not only when someone else is viewing the room. |
| **BUG-9** | ⚠️ Partial | Groups now support add member, remove member, rename/update, admin promotion/demotion and leave, using atomic `$pull`/`$push` updates (the old read-modify-write `save()` path is gone). Still missing: an explicit group-delete endpoint, and leaving a 2-member group is still blocked. |
| **BUG-10** | ✅ Fixed | Activity queries no longer filter on a non-existent `deletedAt`; login no longer silently reactivates accounts (reactivation is explicit via `/auth/reactivate`); mute labels are normalised to `forever`; re-sending a declined friend request intentionally remains a normal new request (standard behaviour, left unchanged). |
| **BUG-11** | ✅ Fixed | Errors are logged with method, URL, code, message, stack and request ID. Only a whitelist of public error codes is returned to clients; unknown internal errors become a generic 500. Socket catch blocks are no longer silent. |

---

## 4. Performance and scalability

| ID | Status | What changed |
|---|---|---|
| **PERF-1** | ✅ Fixed | `GET /api/chats` is cursor-paginated, uses the denormalised `lastMessageAt` ordering and batched participant/receipt/presence lookups instead of per-chat queries. |
| **PERF-2** | ✅ Fixed | `lastActiveAt` is only written when it is older than five minutes, and auth lookups use `lean`. |
| **PERF-3** | ✅ Fixed | Added indexes for `Message.readBy.user`, `Activity.acknowledgedAt`, `Friendship.status`, notification dedupe, chat ordering and message text search. Unread/update work is batched. |
| **PERF-4** | ✅ Fixed | Per-user image storage quota is enforced (`STORAGE_QUOTA_EXCEEDED`), upload limits are tighter, and account-deletion image cleanup runs as a tracked background job. |
| **PERF-5** | ⚠️ Partial | Presence events are rate-limited per socket and only sent to non-blocked friends after privacy checks. The fan-out is still per-connection database work; there is no debounce or shared cache yet. |
| **PERF-6** | ✅ Fixed | Group notifications are batched instead of created one at a time, and message search uses a text index rather than an unindexed regex. |

---

## 5. Frontend and maintainability

| ID | Status | What changed |
|---|---|---|
| **FE-1** | ⚠️ Partial | About 1,260 dead lines (~44%) were removed from `app.jsx`, and the file is smaller and easier to review. It is **still compiled `jsxDEV` output**; the repo still has no JSX source plus build step. |
| **FE-2** | ✅ Fixed | The unused `Dashboard`, `Timeline`, `Chat` and `Profile` components were deleted from `app.jsx`; only the rendered components remain. |
| **FE-3** | ❌ Not done | The app still loads React, three.js, anime.js, lucide and socket.io-client from `esm.sh` at runtime. Libraries are not vendored and there are no integrity hashes. |
| **FE-4** | ⚠️ Partial | The API base is configurable via `__FEELTOK_API_BASE__` instead of being hard-coded to `localhost:4000`. One manual cache-busting import (`components/timeline.jsx?friend-selector-v3`) still exists in `app.jsx`; content-hashed build output is not in place. |
| **FE-5** | ✅ Fixed | `lib/*.ts` files were renamed to `.js` and all imports updated; no plain JavaScript is masquerading as TypeScript. |
| **FE-6** | ❌ Not done | No browser-based accessibility audit (axe/Lighthouse) was run, so modal focus handling, alt text and contrast remain unverified. |
| **FE-7** | ✅ Fixed | Mindfulness sessions and points are persisted server-side (start/complete/abandon endpoints and session model). The UI now reads/writes the server instead of only `localStorage`. |

---

## 6. Testing and quality

| ID | Status | What changed |
|---|---|---|
| **TEST-1** | ⚠️ Partial | Test count rose from 11 to **39**, with new coverage for hardening and regressions (login comparison, socket security, friends/blocking, exports, static serving, etc.). **No database-backed integration tests** were added: `mongodb-memory-server` could not download its MongoDB binary in this environment (timeout). |
| **TEST-2** | ✅ Fixed | Added ESLint (`eslint.config.js`), Prettier (`.prettierrc.json`), `engines.node >= 20`, npm scripts (`lint`, `format`, `test:backend`), and a GitHub Actions CI workflow that runs `npm ci`, lint, tests and `npm audit`. |

**Still recommended for TEST-1:** integration tests against `mongodb-memory-server` or a disposable database for login/session revoke (including sockets), the friend-request state machine, the privacy matrix, notification de-duplication, attachment download permissions, CSRF rejection, and account deletion.

---

## 7. Operations, configuration and documentation

| ID | Status | What changed |
|---|---|---|
| **OPS-1** | ✅ Fixed (docs) / ⚠️ team action | README and `.env.example` now document per-developer databases and least-privilege users. **The shared Atlas password still needs to be rotated by the team** — this cannot be done from the repository. |
| **OPS-2** | ✅ Fixed | Database connection now retries with back-off, tracks connection state and logs connect/disconnect/error events instead of staying degraded until restart. |
| **OPS-3** | ✅ Fixed | Added `COOKIE_SAME_SITE` (defaults to `strict` in production, `lax` in development) and documented the shared-parent-domain / reverse-proxy topology in the README. |
| **OPS-4** | ✅ Fixed | Added graceful shutdown (`SIGTERM`/`SIGINT`), `Dockerfile`, `docker-compose.yml`, `.dockerignore`, and documented `TRUST_PROXY`. |
| **OPS-5** | ✅ Fixed | A warning is logged when development JWT/CSRF secrets are generated ephemerally, so restarts logging everyone out is no longer silent. |
| **OPS-6** | ✅ Fixed | `server.py` was removed; `server.js` is the single static server. |

---

## Remaining work (not fixed on this branch)

1. **FE-1 — real frontend source + build**
   `app.jsx` remains compiled `jsxDEV` output. Commit JSX/TSX sources and add a Vite or esbuild build so the dev runtime is not shipped and the source is reviewable.

2. **FE-3 — vendor runtime dependencies**
   Remove the `esm.sh` import map and `lib/socket.js` URL import. Vendor or bundle React, React DOM, three.js, anime.js, lucide-react and socket.io-client with pinned versions and integrity hashes.

3. **FE-4 — remove the last manual cache-bust**
   `app.jsx` still imports `./components/timeline.jsx?friend-selector-v3`. Replace this with content-hashed build output once FE-1 is done.

4. **FE-6 — accessibility audit**
   Run axe or Lighthouse on the main flows (auth, chat, settings, modals, timeline) and fix the findings. Reduced-motion support is already present; focus trapping and alt text are still unverified.

5. **TEST-1 — database integration tests**
   Add DB-backed tests for the critical flows listed in Section 6. The blocker was the `mongodb-memory-server` binary download timing out; use a disposable local/CI MongoDB instead.

6. **BUG-9 — finish group management**
   Add an explicit group-delete endpoint (owner/admin) and decide whether a 2-member group should be leavable or must be deleted instead.

7. **PERF-5 — presence debounce/batch**
   Add a short debounce or shared presence cache so connect/disconnect bursts do not run a friendship query and fan-out per event.

8. **OPS-1 — rotate the shared Atlas credentials**
   The repository documents per-developer databases, but the team must rotate the previously shared password and issue least-privilege users from the Atlas console.

9. **BUG-10 — declined friend-request resend (optional product decision)**
   Intentionally left as standard behaviour: a declined request can be sent again as a new request. If product wants a cooldown or block, that is a separate decision.

### Environment blocker (not a code issue)

The current MongoDB Atlas cluster is still unreachable from this environment because of **Atlas Network Access**. Database credentials cannot change network rules. To run the app against Atlas, either:

- add the current IP (or `0.0.0.0/0` for development) in **Atlas → Network Access**, or
- provide `ATLAS_PUBLIC_KEY`, `ATLAS_PRIVATE_KEY` and `ATLAS_PROJECT_ID` so the allowlist can be updated via the Atlas API.

---

## Deployment notes

Required/important environment variables:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Database connection string |
| `JWT_SECRET`, `CSRF_SECRET` | At least 32 characters; production refuses weak/missing values |
| `SMTP_URL` | Nodemailer transport for password reset and email-change verification |
| `APP_URL` / `FRONTEND_ORIGIN` | Links in emails and allowed CORS/WebSocket origins |
| `COOKIE_SAME_SITE` | `strict` by default in production; use `lax`/`none` only with the matching topology |
| `TRUST_PROXY` | `true`/`1`/number when running behind a reverse proxy |
| `SESSION_DAYS` | Session lifetime in days |

Before going live:

- Rotate the database password that was previously shared in chat.
- Put the frontend and API on a shared parent domain, or use a reverse proxy, so `SameSite=strict` cookies still work.
- Configure SMTP; password reset and email-change verification will not deliver without it.
- Run `npm ci && npm run lint && npm test && npm audit` in CI (the workflow is already in `.github/workflows/ci.yml`).

---

## Commit trail on `imp-fix`

```
457cddd fix(SEC-7): key sensitive limiter strictly by authenticated user
533a4fd docs(OPS-1,OPS-3): document per-developer databases, cookies and proxies
2a9c2f6 chore(TEST-2,FE-2,FE-4,FE-5,OPS-3,OPS-4,PERF-6): tooling, config and cleanup
d5e15e3 feat(BUG-4): deliver password reset and email-change verification
98ada80 fix(PRV-4,PRV-6,PRV-7,PRV-8,BUG-8,BUG-10,BUG-11): privacy and consistency fixes
90a44bc fix(SEC-6,SEC-7,SEC-9,SEC-10): harden login, sensitive actions, CSRF and lookup
b40f556 fix(SEC-3): revoke live sockets on logout, password change and account deletion
```
