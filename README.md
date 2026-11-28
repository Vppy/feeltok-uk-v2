# FeelTok UK v2

The repository contains the existing static FeelTok frontend plus a CommonJS Node/Express backend foundation. The frontend remains build-free: start its MIME-aware preview server with `python3 server.py 3000`, then open `http://localhost:3000/`. React, three.js, anime.js v4 and lucide-react load through an import map.

The repository preview server is required for local Python previews because Python's default static server does not identify `.jsx` and `.ts` module files as JavaScript. A production static host should likewise serve these files with a JavaScript MIME type.

Route views: `/`, `/auth`, `/dashboard`, `/timeline`, `/chat`, `/invite`, `/profile`, `/settings`, `/mindfulness`, `/calendar`, `/notifications`, `/admin` and `/admin/activities`.

The legacy dashboard/timeline helpers in `lib/api.ts` retain their preview fallback until those pages are migrated. My Profile, Notifications and Settings use the real API boundary and do not fabricate account data. API requests use the backend at `http://localhost:4000/api` by default; set `window.__FEELTOK_API_BASE__` before loading if the backend is hosted elsewhere. State-changing requests obtain a CSRF token and send it with the HTTP-only session cookie.

Backend endpoint contract: POST `/api/auth/register`, `/login`, `/logout`, `/logout-all`, `/forgot-password`, `/reset-password`; GET/PATCH/DELETE `/api/users/me`; GET `/api/users/me/data-export`, `/sessions`, `/security-events`, `/blocked`, `/friends`; PATCH `/api/users/me/privacy`, `/notification-preferences`, `/dnd`; GET/POST `/api/activities`; GET `/api/activities/:id`; POST `/api/activities/:id/acknowledge` and `/reciprocate`; GET/POST `/api/invites`; GET/POST/PATCH/DELETE `/api/notifications`; GET/POST `/api/chats`; GET/POST `/api/chats/:id/messages`; POST `/api/uploads/image`. Mongo Mongoose schemas live under `models` for User, Invite, Activity, Message, Notification, Session, SecurityEvent, Friendship and Chat. Socket.IO authenticates the session cookie and supports `chat:join`, `message:send`, `message:new`, `typing`, `presence` and `message:read`.

## Local commands

Install backend dependencies and create local configuration:

```sh
npm install
cp .env.example .env
```

Run the API in one terminal:

```sh
npm run start:backend
```

Run the frontend preview in a second terminal:

```sh
python3 server.py 3000
```

Open `http://localhost:3000/`. `MONGODB_URI` is intentionally blank in `.env.example`; `/healthz` works without MongoDB, while account/data routes and GridFS profile-image routes return `503 DATABASE_UNAVAILABLE` until the shared MongoDB connection is configured. SMTP remains an external opt-in service. Use `npm run dev:backend` for Node's watch mode and `npm run test:backend` for the no-Mongo backend tests.

Tailwind tokens are specified in `tailwind.config.js` for a later Next.js build. This environment serves static files directly; `styles.css` provides the equivalent utility surfaces.
