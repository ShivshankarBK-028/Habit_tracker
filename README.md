# DisciplineOS

DisciplineOS is a small-group habit and task tracker. The React frontend and Java API run independently; the API stores profiles, habits, daily habit logs, and tasks in MongoDB. Profile selection is a workspace selector, not authentication. Anyone who can reach the API can select any profile, so do not store sensitive data or expose the service publicly.

## Requirements

- Java 21 JDK
- Node.js 22.12+ and npm
- MongoDB Atlas account (or a local MongoDB instance)
- Internet access for the first Maven/npm dependency download

Spring Boot **3.5.7** and Java **21** are pinned in [backend/pom.xml](./backend/pom.xml). The frontend uses React, TypeScript, Vite, React Router, Recharts, and Lucide icons.

## Project structure

```text
frontend/
  src/components/       Shared modal and toast components
  src/context/          API-loaded profile state and UI actions
  src/pages/            Dashboard, habits, tasks, calendar, analytics, settings
  src/services/         HTTP client, API services, calculations, legacy storage export
  src/types/            Shared UI data types
backend/
  src/main/java/...     Spring controllers, Mongo documents/repositories, streak calculations
  src/main/resources/   Environment-based Spring configuration
  src/test/             API health and streak unit tests
```

## MongoDB Atlas setup

1. Create an account at [MongoDB Atlas](https://www.mongodb.com/atlas/database) and create a free/shared cluster.
2. In **Database Access**, create a database user with a strong password. Do not reuse your Atlas account password.
3. In **Network Access**, add the public IP address of the machine running the backend. Avoid `0.0.0.0/0` except for short-lived testing; it allows access attempts from anywhere.
4. In the cluster page, choose **Connect → Drivers**, select Java, and copy the connection string. Replace `<password>` and add the database name, for example `...mongodb.net/disciplineos?retryWrites=true&w=majority`.
5. URL-encode special characters in the database password. Keep the complete URI private.
6. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` to the Atlas URI. `.env` is ignored by Git. Alternatively, set `MONGODB_URI` in the shell before running Maven.
7. No collections need to be created manually. Spring Data creates the `profiles`, `habits`, `habit_logs`, and `tasks` collections and indexes on first use.

Example MongoDB document shapes (values are illustrative):

```json
// profiles
{ "_id": "ObjectId", "name": "Alex", "theme": "dark", "createdAt": "2026-01-01T10:00:00Z" }
// habits
{ "_id": "ObjectId", "profileId": "profile ObjectId", "name": "Read", "category": "EDUCATION", "type": "POSITIVE", "frequency": "WEEKDAYS", "days": [], "active": true }
// habit_logs
{ "_id": "ObjectId", "profileId": "profile ObjectId", "habitId": "habit ObjectId", "date": "2026-01-01", "status": "COMPLETED", "note": "" }
// tasks
{ "_id": "ObjectId", "profileId": "profile ObjectId", "title": "Plan the week", "priority": "MEDIUM", "status": "PENDING", "dueDate": "2026-01-02" }
```

Habit history is stored separately from habit definitions. A unique compound index prevents duplicate logs for the same profile, habit, and date; other compound indexes support profile/date queries.

## Environment variables

Copy templates before editing them:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

| Variable | Used by | Purpose | Default |
|---|---|---|---|
| `MONGODB_URI` | Backend | Mongo connection string | Local Mongo at `mongodb://localhost:27017/disciplineos` |
| `SERVER_PORT` | Backend | API port | `8080` |
| `FRONTEND_ORIGIN` | Backend | Comma-separated allowed browser origins for CORS | `http://localhost:5173,http://127.0.0.1:5173` |
| `VITE_API_BASE_URL` | Frontend | API base path | `/api` |
| `API_PROXY_TARGET` | Vite dev server | Backend proxy target | `http://localhost:8080` |

Do not put database credentials or other secrets in `VITE_*` variables. Vite embeds those values in the public browser bundle. The backend reads `backend/.env` through Spring's optional config import; environment variables also take precedence.

## Run the application

Start MongoDB/Atlas connectivity first, then open two PowerShell terminals.

Backend terminal:

```powershell
cd backend
Copy-Item .env.example .env   # only once; set MONGODB_URI in this file
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run
```

Frontend terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env   # optional; defaults are suitable for local development
npm run dev
```

Open <http://localhost:5173>. The frontend calls the API through Vite's `/api` proxy. For a separately hosted frontend, set `VITE_API_BASE_URL` to the API base URL and set backend `FRONTEND_ORIGIN` to the exact frontend origin.

Independent checks:

```powershell
# frontend
cd frontend
npm run test
npm run build

# backend
cd backend
.\mvnw.cmd test
```

## Test the API

With the backend running, health can be checked without a profile:

```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

Create a profile and use its returned `id` for all scoped data routes:

```powershell
$profile = Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/profiles -ContentType 'application/json' -Body '{"name":"Alex","theme":"dark"}'
$profile.id
Invoke-RestMethod "http://localhost:8080/api/profiles/$($profile.id)/habits"
```

The API provides profile CRUD; profile-scoped habit and task CRUD; per-habit and date-range habit logs; streak stats; dashboard, calendar, and analytics summaries; and `/api/health`. Invalid references return readable errors and records are queried using both record and profile IDs.

## Existing LocalStorage data

The old browser LocalStorage key is not read, overwritten, or deleted by the backend-connected app. Settings includes **Export JSON** to download `disciplineos.local.v1` as a backup. Profile selection is stored locally only as a preference; habits, logs, and tasks are loaded from MongoDB. There is no automatic importer yet; use the exported file as a source when adding legacy records through the API.

## Streak rules

Only `COMPLETED` logs count toward current/longest streaks and successful-day totals. `SKIPPED`, `MISSED`, `PARTIAL`, and missing logs break a streak on a scheduled day. Unscheduled days do not break a streak. An unlogged current day is treated as still in progress for current-streak calculation. Dates use ISO `YYYY-MM-DD` values and Java `LocalDate` to avoid instant/timezone shifts.

## Troubleshooting

- **Mongo server selection / timeout:** verify the URI, Atlas cluster status, network access IP allowlist, and database-user credentials. Make sure special password characters are URL-encoded.
- **Authentication failed:** confirm the database user and password in Atlas Database Access; they are separate from your Atlas login.
- **Frontend says API unavailable:** start the backend, check `http://localhost:8080/api/health`, and confirm `API_PROXY_TARGET` if using a non-default port.
- **CORS error:** use the Vite proxy for local development, or set `FRONTEND_ORIGIN` to the frontend's exact scheme/host/port.
- **Java release 21 not supported:** verify `java -version` and `JAVA_HOME` point to a JDK 21 installation.

## Limitations

There is no authentication/authorization. Profile IDs are a convenience for separating friend-group data, not a security boundary. Anyone able to call this API can read or modify profile data. Do not expose the API publicly or store sensitive information until a proper authentication and authorization system is added.
