# FeelTok

*Feel the need. Knead the feel.*

FeelTok is a gentle social space for sharing feelings, thoughtful messages and everyday connection. The application combines an expressive React frontend with an authenticated Node.js API and a shared MongoDB Atlas database.

[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React 18.3.1](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=20232A)](https://react.dev/)
[![Express 5.1.0](https://img.shields.io/badge/Express-5.1.0-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Socket.IO 4.8.1](https://img.shields.io/badge/Socket.IO-4.8.1-010101?logo=socket.io&logoColor=white)](https://socket.io/)

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Running Tests](#running-tests)
- [Troubleshooting](#troubleshooting)
- [Team Contributions](#team-contributions)
- [Security and Configuration Notes](#security-and-configuration-notes)

## Features

### My Profile

- Authenticated profile editing for name, story, roles, status and favourite emotion.
- Activity statistics, activity history, Sent/Received filtering and friend management.
- Profile-picture cropping, zooming, repositioning, replacement and removal.
- Cover-photo selection, replacement and removal.
- Avatar initials fallback when no usable profile image is available.
- Profile and cover images are validated, processed and stored in MongoDB GridFS.

### Notifications

- Authenticated notification centre with unread counts, search and filters.
- Mark-read, mark-unread, bulk delete, restore and clear-all actions.
- Notification mute and unmute controls.
- Friend-request actions with duplicate-submission protection.
- Real-time notification and unread-count events through the authenticated Socket.IO connection.

### Settings

- Profile, notification, privacy and do-not-disturb preferences.
- Online-status, last-seen, read-receipt and contact-permission controls.
- Blocked-user and friendship management.
- Active-session review, session revocation and logout-all.
- Security history and personal-data export.
- Password, account deactivation and account deletion flows with confirmation screens.

### Authentication and security

- Direct registration without an invitation code.
- Email/password login with duplicate-email and invalid-credential handling.
- bcrypt password hashing, JWT-backed sessions and HTTP-only cookies.
- CSRF protection, input validation, rate limiting, ownership checks and privacy enforcement.

The repository also contains routes owned by other team members. Those routes may still contain preview or partial integrations and are not represented as complete here unless explicitly listed above.

## Technology Stack

| Area | Technology | Version or implementation |
| --- | --- | --- |
| Frontend | React and React DOM | 18.3.1, loaded through the browser import map |
| Frontend | Lucide React | 0.468.0 |
| Frontend | Three.js | 0.170.0 |
| Frontend | Anime.js | 4.0.0 |
| Frontend | HTML, CSS and browser ES modules | Build-free static frontend |
| Backend | Node.js | 18 or newer recommended |
| Backend | Express | 5.1.0 |
| Backend | Helmet, CORS, rate limiting | Helmet 8.1.0, CORS 2.8.5, express-rate-limit 8.1.0 |
| Backend | Multer and Sharp | Image upload and server-side image processing |
| Database | MongoDB Atlas | Shared `Cluster0`, `FeelTok` database |
| Database | Mongoose | 8.18.0 |
| Database | MongoDB GridFS | `profileImages` bucket for profile and cover images |
| Authentication | JSON Web Tokens | `jsonwebtoken` 9.0.2 |
| Authentication | Password and session security | bcrypt 6.0.0, HTTP-only cookies and CSRF tokens |
| Real-time communication | Socket.IO | Server and browser client 4.8.1 |
| Frontend preview server | Node.js | `server.js`, Node standard library |

## Prerequisites

Install the following software before starting:

- [Git](https://git-scm.com/downloads).
- [Node.js 20 or newer](https://nodejs.org/en/download/). npm is included with Node.js.
- [npm](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm), normally installed with Node.js.
- Access to a MongoDB database (Atlas or local). Each developer should use their own database rather than sharing one cluster and credential set.

Node.js 20 or newer is required (`engines.node`); the backend test suite uses the built-in `fetch` API. No global React, Express or MongoDB installation is required.

## Installation and Setup

### Step 1 — Clone the repository

Clone the `pns` branch and enter the project directory:

```sh
git clone -b pns https://github.com/Vppy/feeltok-uk-v2.git
cd feeltok-uk-v2
```

### Step 2 — Install dependencies

The repository includes `package-lock.json`, so use `npm ci` for a clean, reproducible installation:

```sh
npm ci
```

If you are actively changing dependencies, use `npm install` and commit the resulting lockfile update with the dependency change.

### Step 3 — Configure environment variables

Create a private local environment file from the example:

macOS or Linux:

```sh
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Open `.env` and replace the placeholders. Never commit `.env` or paste its contents into an issue, chat or pull request. Generate long random values for `JWT_SECRET` and `CSRF_SECRET`; for example:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use the shared MongoDB credentials supplied securely by the team. Do not create a second database or place a real password in this README.

| Variable | Purpose | Required? |
| --- | --- | --- |
| `NODE_ENV` | Runtime mode. Use `development` locally and `production` for a deployed backend. | Optional; defaults to `development` |
| `PORT` | Backend listening port. | Optional; defaults to `4000` |
| `TRUST_PROXY` | Number of trusted reverse-proxy hops. Keep `0` for direct local development. | Optional; defaults to `0` |
| `COOKIE_SAME_SITE` | Cookie SameSite policy: `strict`, `lax` or `none`. Use `none` only when the frontend and API are on different sites and both use HTTPS. | Optional; defaults to `strict` in production and `lax` in development |
| `MONGODB_URI` | Connection string for the shared Atlas `Cluster0` and `FeelTok` database. | Required for authentication, profile data, notifications, sessions, GridFS and other data routes; may be blank for health-only startup |
| `FRONTEND_ORIGIN` | Comma-separated browser origins allowed by CORS and Socket.IO. | Optional; defaults to `http://localhost:3000` |
| `JWT_SECRET` | Signs session JWTs. | Required in production and recommended locally; production requires at least 32 characters |
| `CSRF_SECRET` | Signs CSRF tokens. | Required in production and recommended locally; production requires at least 32 characters |
| `JWT_EXPIRES_IN` | JWT lifetime such as `30d`. | Optional; defaults from `SESSION_DAYS` |
| `SESSION_DAYS` | Default session lifetime in days. | Optional; defaults to `30` |
| `EMAIL_FROM` | Sender name/address for password reset and email verification messages. | Optional; defaults to `FeelTok <no-reply@feeltok.local>` |
| `SMTP_URL` | SMTP connection URL used by Nodemailer. | Optional for startup; required for password reset and email-change verification |

For local development, the default `FRONTEND_ORIGIN` and `PORT` match the commands below. Restart the backend after changing `.env`.

**Deployment topology (SameSite and TRUST_PROXY):** session and CSRF cookies use `SameSite=Strict` in production. Serve the frontend and API from the same site (for example `app.example.com` and `api.example.com` under a shared parent domain, or both behind one reverse proxy) so the browser sends the cookies. If a proxy terminates TLS, set `TRUST_PROXY` to the number of trusted hops (usually `1`) so client IPs and rate-limit buckets stay correct. Do not set it to `true` unless every proxy hop is trusted.

### Step 4 — Configure MongoDB Atlas

Use a per-developer database on the team's Atlas project (or a local MongoDB). Do not share one database or one credential set across the whole team.

1. Sign in to the MongoDB Atlas account and open the project cluster.
2. In **Network Access**, add the public IP address of the machine running the backend. Prefer a single IP over `0.0.0.0/0`; if you temporarily allow all addresses, remove the rule as soon as you are done.
3. Create a least-privilege database user for your own database (read/write on that database only). Keep the credential in your local `.env` and the team's approved secret store.
4. Set `MONGODB_URI` in `.env` to your connection string, using a database name unique to you (for example `FeelTok_dev_yourname`). A connection string has this general shape:

   ```text
   mongodb+srv://<username>:<password>@<cluster-host>/FeelTok?retryWrites=true&w=majority
   ```

5. Restart the backend and check `/readyz`. A successful readiness response confirms that the API can reach MongoDB.

Profile and cover images use the backend's MongoDB GridFS bucket named `profileImages`. The backend creates and manages the GridFS files and chunks when an authenticated upload is made; no Cloudinary account or manual migration is required.

### Step 5 — Start the backend

From the project root, start the API:

```sh
npm run start:backend
```

The backend listens on `http://localhost:4000` by default. Keep this terminal open. If `MONGODB_URI` is blank or Atlas access is not yet authorised, the server still starts, `/healthz` responds successfully, and database-backed requests return an explicit `503 DATABASE_UNAVAILABLE` response.

For Node's development watch mode, use:

```sh
npm run dev:backend
```

### Step 6 — Start the frontend

Open a second terminal in the project root and run the repository's MIME-aware preview server.

macOS or Linux:

```sh
npm run start:frontend
```

Windows:

```powershell
npm run start:frontend
```

`server.js` must be used because the frontend loads `.jsx` and `.ts` browser modules directly and needs JavaScript MIME types. It also serves the client-side routes such as `/profile`, `/notifications` and `/settings` through the application shell. A generic static server may return the wrong MIME type or a directory/404 response.

### Step 7 — Open FeelTok

With both terminals running, open [http://localhost:3000](http://localhost:3000).

| Resource | URL | Expected use |
| --- | --- | --- |
| Frontend | [http://localhost:3000](http://localhost:3000) | FeelTok application |
| Backend | [http://localhost:4000](http://localhost:4000) | API server |
| API base | [http://localhost:4000/api](http://localhost:4000/api) | REST API namespace |
| Health | [http://localhost:4000/healthz](http://localhost:4000/healthz) | Process health; works without MongoDB |
| Readiness | [http://localhost:4000/readyz](http://localhost:4000/readyz) | MongoDB readiness; returns `503` until connected |

The frontend uses `http://localhost:4000/api` by default. If the backend is hosted elsewhere, set `window.__FEELTOK_API_BASE__` before `app.jsx` loads and update `FRONTEND_ORIGIN` to the exact frontend origin.

## Quick Start

After the initial setup and `.env` configuration, use two terminals.

Backend terminal:

```sh
npm run start:backend
```

Frontend terminal:

```sh
npm run start:frontend
```

Then open [http://localhost:3000](http://localhost:3000).

## Project Structure

```text
feeltok-uk-v2/
├── app.jsx                         # Browser React application and route shell
├── index.html                      # Root HTML shell and import map
├── server.js                       # MIME-aware Node frontend server
├── package.json                    # npm scripts and backend dependencies
├── package-lock.json               # Reproducible dependency lockfile
├── .env.example                    # Safe configuration template
├── backend/
│   ├── app.js                      # Express middleware and route registration
│   ├── server.js                   # HTTP, MongoDB startup and Socket.IO setup
│   ├── config/                     # Environment and database configuration
│   ├── middleware/                 # Authentication, CSRF, validation and errors
│   ├── routes/                     # Auth, users, activities and social APIs
│   ├── services/                   # Sessions, privacy, exports and GridFS images
│   ├── socket.js                   # Authenticated Socket.IO events
│   └── test/                       # Isolated no-Mongo automated tests
├── components/
│   ├── profile-page.jsx            # My Profile
│   ├── notifications.jsx           # Notifications and notification bell
│   ├── settings-page.jsx           # Settings
│   └── ...                         # Other team-owned page components
├── models/                         # Mongoose schemas and relationships
├── lib/                            # Frontend API, Socket.IO and animation helpers
├── styles/                         # Profile, settings and shared feature styles
├── dashboard/
├── timeline/
├── chat/
├── mindfulness/
├── calendar/
├── notifications/
└── admin/
```

The frontend is intentionally build-free in this repository. React and the other browser modules are resolved through the import map in each HTML entrypoint. The backend is CommonJS Node.js and exposes the REST API under `/api`.

Important assigned-page API areas include:

- `/api/auth` for registration, login, sessions and logout.
- `/api/users/me` for profile, privacy, preferences, sessions, security history, export and account management.
- `/api/invites` for one-time, database-backed invitation links and their QR images; registrations redeem the link token.
- `/api/mindfulness/sessions` for authenticated mindfulness completion history and points.
- `/api/moods` for the daily mood record used by the dashboard.
- `/api/activities` for activity history and statistics.
- `PATCH /api/activities/:id` updates a feeling owned by the signed-in sender within 15 minutes; `DELETE /api/activities/:id` deletes only a feeling owned by that sender. Both use the existing session, CSRF and activity authorization middleware.
- `GET /api/chats` includes each conversation's latest message and the signed-in user's unread message count. Existing chat creation, message history, send and read endpoints remain under `/api/chats`.
- Activity and message image uploads are not available yet. The existing `/api/uploads/image` endpoint only stores profile avatars and covers.
- `/api/notifications` for notification retrieval and management.
- `/api/uploads/image` and `/uploads/:id` for authenticated GridFS image storage and access.

## Running Tests

Run the repository's automated backend suite without requiring MongoDB:

```sh
npm test
```

The same suite can be run explicitly with:

```sh
npm run test:backend
```

The tests cover health and readiness behaviour, CSRF issuance and enforcement, explicit database-failure responses, schema invariants, bcrypt password handling, JWT session claims, public-user sanitisation, role checks, input validation and notification mute behaviour. They use isolated test logic and do not populate the running application with mock records.

Check dependency vulnerabilities with:

```sh
npm audit
```

Check the backend manually after starting it:

```sh
curl -i http://localhost:4000/healthz
curl -i http://localhost:4000/readyz
```

`/healthz` should return HTTP `200` with `"ok": true` when the process is running. `/readyz` returns HTTP `200` only when MongoDB is connected; it returns HTTP `503` with a database-unavailable state when Atlas is not configured or authorised yet. This is expected before shared database access is available.

## Troubleshooting

| Problem | Possible cause | Solution |
| --- | --- | --- |
| White blank screen | The frontend was opened as a file, served with the wrong MIME type, or a JavaScript module failed to load. | Start `npm run start:frontend`, open `http://localhost:3000`, and inspect the browser console and Network panel for the first failed module or API request. |
| Application does not load | One or both local servers are not running, or the URL/port is wrong. | Keep `npm run start:backend` and `npm run start:frontend` running in separate terminals, then refresh `http://localhost:3000`. |
| Missing dependencies | `node_modules` has not been installed or is incomplete. | Run `npm ci` from the repository root. |
| Incorrect frontend startup command | A generic server does not understand the repository's module MIME types or client routes. | Use `npm run start:frontend`. |
| JSX or TypeScript MIME error | `.jsx` or `.ts` was served as `text/plain` or another non-JavaScript type. | Stop the generic server and use the repository's `server.js`. |
| Missing environment variables | `.env` was not created, contains placeholders, or the backend was not restarted after editing it. | Copy `.env.example` to `.env`, fill the required values, then restart the backend. |
| MongoDB connection failure | The URI, credentials, database name or network access is incorrect. | Check `MONGODB_URI`, use the shared `FeelTok` database, confirm the Atlas user, and check `/readyz`. Never put credentials in source code. |
| MongoDB Atlas IP authorisation | The current public IP is not allowed by Atlas Network Access. | Add the machine's current public IP to the existing `Cluster0` Network Access list, wait for the rule to apply, then restart and retry. |
| Backend is not running | Port 4000 is closed or the Node process exited. | Run `npm run start:backend` and read the terminal output. Confirm with `curl http://localhost:4000/healthz`. |
| Port 3000 is already in use | Another frontend server owns the port. | Stop the conflicting process or choose another frontend port, then update `FRONTEND_ORIGIN` and the frontend API configuration consistently. |
| Port 4000 is already in use | Another backend process owns the port. | Stop the conflicting process, or change `PORT` and update the frontend API base and `FRONTEND_ORIGIN` to match. |
| CORS error | `FRONTEND_ORIGIN` does not exactly match the browser origin, or the backend was not restarted. | Set `FRONTEND_ORIGIN=http://localhost:3000`, without an unexpected port or hostname, restart the backend and reload the page. |
| Login or registration fails | MongoDB is not ready, credentials are invalid, the email already exists, or the CSRF/session request failed. | Confirm `/readyz` is healthy, use valid credentials, check the backend terminal and browser console, and do not bypass the error with mock data. |
| Profile picture or cover upload fails | MongoDB/GridFS is unavailable, the file is unsupported, or the image exceeds the upload limits. | Confirm Atlas readiness and use a valid JPG, PNG or WebP image within the server's supported size and dimension limits. |
| SMTP configuration is missing | Email delivery is an external shared dependency and is not configured in the local environment. | Leave email-dependent features in their genuine unavailable state until the team supplies `SMTP_URL` and sender configuration. Do not add a fake SMTP service. |

Do not open `index.html` directly with `file://`. Do not use Live Server or `python3 -m http.server` unless it has been configured to provide the required JavaScript MIME types and route handling; those servers are not the supported setup for this repository.

When a blank screen appears, open browser developer tools, check **Console** for the first uncaught exception, then check **Network** for failed `.jsx`, `.ts`, API or import-map requests. A database-backed request returning `503 DATABASE_UNAVAILABLE` is an expected backend error before MongoDB Atlas access is configured; it should appear as an in-app error state rather than a fabricated success.

## Team Contributions

Current page assignments:

**Suyog**

- My Profile.
- Notifications.
- Settings.

**Uzair**

- Home.
- Timeline.
- Messages.

**Vaishnavi**

- Mindfulness.
- Calendar.
- Invite a Friend.

## Security and Configuration Notes

- Keep `.env` private. Only `.env.example` belongs in the repository; it contains placeholders only.
- Share MongoDB usernames, passwords and connection strings through the team's approved secure channel.
- JWTs are used for session authentication and are stored in HTTP-only cookies. Session records support expiry and revocation.
- Passwords are hashed with bcrypt and are never returned in public user payloads.
- State-changing requests use CSRF protection, and the API applies request validation and rate limits.
- Helmet, CORS restrictions and ownership checks protect browser/API boundaries.
- Profile and cover image uploads are type-checked, dimension-limited and processed with Sharp before storage in MongoDB GridFS.
- Privacy, blocking, friendship and resource-ownership rules are enforced by the backend rather than only by the frontend.
- Password reset and email-change verification links are single-use and expire (one hour and 24 hours respectively). They require `SMTP_URL`; without it the API returns `EMAIL_SERVICE_UNAVAILABLE` instead of pretending the message was sent.
- Deactivated accounts must explicitly reactivate with their password; signing in no longer silently re-enables them.
- The backend can start without MongoDB for health checks and no-Mongo tests, but authenticated account and data functionality is not available until Atlas connectivity is ready.
