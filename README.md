# FeelTok UK v2

Standalone static-preview implementation; no build step or install required. Open `index.html` on a static host or preview server. React, three.js, anime.js v4 and lucide-react load through an import map.

Route views: `/`, `/auth`, `/dashboard`, `/timeline`, `/chat`, `/invite`, `/profile`, `/mindfulness`, `/calendar`, `/notifications`, `/admin` and `/admin/activities`.

Typed API boundary: `lib/api.ts` uses realistic local mock behavior by default. Set `window.__FEELTOK_USE_API__ = true` before loading to use `/api` routes. Authentication integration should use HTTP-only JWT cookies, same-site cookie policy, and CSRF tokens on state-changing requests. `lib/socket.ts` defines Socket.IO event contracts.

Backend endpoint contract: POST `/api/auth/register`, `/login`, `/logout`, `/forgot-password`, `/reset-password`; GET/PATCH/DELETE `/api/users/me`; GET `/api/users/me/data-export`; GET/POST `/api/activities`; GET `/api/activities/:id`; POST `/api/activities/:id/acknowledge` and `/reciprocate`; GET/POST `/api/invites`; GET `/api/invites/:id`; GET/POST `/api/notifications`; PATCH `/api/notifications/preferences`; GET/POST `/api/chats`; GET/POST `/api/chats/:id/messages`. Mongo Mongoose schemas live under `models` for User, Invite, Activity, Message and Notification. Socket events: `message:send`, `message:new`, `typing`, `presence`, `message:read`.

Tailwind tokens are specified in `tailwind.config.js` for a later Next.js build. This environment serves static files directly; `styles.css` provides the equivalent utility surfaces.
