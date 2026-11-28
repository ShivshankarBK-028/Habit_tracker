# DisciplineOS

DisciplineOS is a small private productivity app for a friend group. It keeps the existing React UI and Java/MongoDB data model, with JWT login, friend progress summaries, and one shared text chat.

## Requirements

- Java 21
- Node.js 22.12+ and npm
- MongoDB locally for development and integration tests, or MongoDB Atlas

## Run locally

1. From the repository root, copy and edit the backend environment file:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   notepad backend/.env
   ```

   Set a unique `JWT_SECRET` (at least 32 bytes) and the first admin username/password. Set `MONGODB_URI` to local MongoDB or Atlas.
2. Start the API:

   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```

3. In another terminal, start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

4. Open <http://localhost:5173> and log in with the bootstrap admin credentials. The first account attaches to an existing profile with the same name (case-insensitive), or creates one if no matching profile exists. The admin can create the other accounts in **Settings → Friend accounts**.

The admin form can attach a new login to an existing unassigned profile, preserving its habits, logs, and tasks, or create a new profile. Public registration is disabled. Use a distinct username and a temporary password of at least 12 characters for each friend.

## Tests and builds

```powershell
# Frontend tests and production build
cd frontend
npm run test
npm run build

# Backend unit, MongoDB integration, security, and health tests (MongoDB must be running locally)
cd ..\backend
.\mvnw.cmd test
```

The Mongo integration tests use the isolated database `disciplineos_integration_test` and drop it after each test. They do not write to the normal `disciplineos` database. The Java version in the project is pinned to 21.

Habit policy: a day counts only when its final log status is `COMPLETED`. `PARTIAL`, `SKIPPED`, `MISSED`, and a missing log on a scheduled day do not count and break a streak. Unscheduled days do not break a streak. An unlogged current day remains in progress. Inactive habits have no scheduled days while inactive; after reactivation, scheduled gaps in that interval break the current streak.

## Authentication and data protection

- Passwords are BCrypt hashes. JWTs expire after `JWT_LIFETIME_HOURS` (12 by default); logout clears the browser token.
- Every `/api/**` route is protected except `/api/auth/login` and `/api/health`.
- The backend loads the account from the verified JWT and checks that `/api/profiles/{profileId}` matches the account’s linked profile. Client-supplied profile IDs do not grant access.
- The Friends endpoints expose usernames and aggregate progress only. They do not return habit notes, task titles/descriptions, password hashes, or JWTs.
- Chat sender identity comes from the authenticated account. Messages are limited to 1,000 characters and the newest 100 messages are loaded.
- Admin bootstrap is one-time: it creates the configured admin only when no admin exists. Keep its credentials private and remove the bootstrap variables after first startup if you do not want automatic creation on a fresh database.

## Environment variables

| Variable | Service | Required/Default | Purpose |
|---|---|---|---|
| `MONGODB_URI` | Backend | Local Mongo default | MongoDB connection string; use Atlas for production |
| `JWT_SECRET` | Backend | Required | HMAC signing secret, at least 32 bytes; use a strong random value in production |
| `JWT_LIFETIME_HOURS` | Backend | `12` | Token lifetime |
| `BOOTSTRAP_ADMIN_USERNAME` | Backend | Empty disables bootstrap | Initial administrator username |
| `BOOTSTRAP_ADMIN_PASSWORD` | Backend | Empty disables bootstrap | Initial admin password, minimum 12 characters |
| `FRONTEND_ORIGIN` | Backend | Local Vite origins | Comma-separated exact CORS origins |
| `SERVER_PORT` | Backend | `8080` | API listen port; Render sets this to `$PORT` |
| `VITE_API_BASE_URL` | Frontend | `/api` | API base URL; set to the HTTPS Render URL plus `/api` in Vercel |
| `API_PROXY_TARGET` | Frontend dev server | `http://localhost:8080` | Vite development proxy target |

Do not place MongoDB or JWT secrets in frontend `VITE_*` variables or commit production values. The root and service `.env.example` files contain placeholders only.

## Existing data migration

Existing `profiles`, `habits`, `habit_logs`, and `tasks` collections remain in place. No migration rewrites those documents.

1. Back up the existing MongoDB database before deploying.
2. Start the backend with `MONGODB_URI` pointing to that same database and set the bootstrap username to match the profile that should become the administrator. The bootstrap creates a user linked to that profile instead of duplicating it.
3. Log in as the admin. In Settings, attach accounts to each remaining unassigned profile. If profile data is still in the old browser LocalStorage, use Settings → Export JSON as a backup; there is no automatic LocalStorage importer.
4. Account and chat collections (`users`, `chat_messages`) are added automatically. MongoDB index creation is enabled on startup; existing habit-log uniqueness and date indexes are retained.

## MongoDB Atlas setup

1. Create an Atlas project and cluster. Create a dedicated database user with a strong password and access limited to the `disciplineos` database.
2. In Atlas Network Access, allow the Render service's outbound IP addresses. If your Render plan does not provide static outbound addresses, use the current Render outbound ranges or explicitly choose an Atlas IP rule that permits the hosted service; avoid broad public access where your plan supports a narrower rule.
3. Copy the Java driver connection string, select the `disciplineos` database in the URI, and URL-encode special characters in the database password.
4. Keep the URI in Render's `MONGODB_URI` secret setting. Atlas connections use TLS. No credentials belong in this repository.

## Deploy on Render and Vercel

### Render backend

1. Push this repository to a private GitHub repository.
2. In Render, create a **Blueprint** from that repository. Render reads [render.yaml](./render.yaml) and builds the API with [backend/Dockerfile](./backend/Dockerfile) on Java 21.
3. Set the requested secrets in the Render service: `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_ORIGIN`, `BOOTSTRAP_ADMIN_USERNAME`, and `BOOTSTRAP_ADMIN_PASSWORD`. Generate `JWT_SECRET` with a secure random generator and use a password of at least 12 characters.
4. Wait for the deploy to finish, then check `https://<render-service>.onrender.com/api/health`. Render terminates HTTPS for the public service.

### Vercel frontend

1. Import the same repository into Vercel and set **Root Directory** to `frontend`.
2. Set `VITE_API_BASE_URL` to `https://<render-service>.onrender.com/api` in the Vercel project’s production environment variables.
3. Deploy and copy the Vercel production origin, such as `https://disciplineos.vercel.app`.
4. Set Render’s `FRONTEND_ORIGIN` to that exact origin (no trailing slash), save, and redeploy the backend. Add any additional approved Vercel origins as comma-separated values.
5. Open the HTTPS Vercel URL on two independent devices, log in with separate accounts, and verify habit isolation, the Friends page, and chat refresh/persistence.

Vercel's SPA rewrite is configured in [frontend/vercel.json](./frontend/vercel.json). Render and Vercel produce HTTPS URLs by default. Atlas, Render, Vercel, and the deployed multi-device flow still require the owner’s accounts and production credentials; they have not been verified from this workspace.

## API overview

- `POST /api/auth/login`, `GET /api/auth/me`
- Existing personal APIs under `/api/profiles/{profileId}` (verified ownership enforced)
- `GET /api/friends`, `GET /api/friends/{userId}`, `GET /api/friends/group-summary`
- `GET /api/chat/messages?limit=100`, `POST /api/chat/messages`
- Admin-only `GET /api/admin/profiles`, `POST /api/admin/users`
- `GET /api/health`
