# Running MeterMaestro

## Quick start (Windows)

Double-click, or run from a terminal:

| Script | Starts | URL |
|--------|--------|-----|
| `start-backend.cmd`  | Spring Boot backend, `demo` profile | http://localhost:8080 (API docs: `/swagger-ui.html`) |
| `start-frontend.cmd` | Next.js frontend (production build) | http://localhost:9002 |
| `start-all.cmd`      | both, in separate windows | — |

Then seed the demo data once, on an empty database:

```bash
npm run seed:demo
```

`start-backend.cmd` first frees port 8080 if a previous run is stuck. **Note:** it stops whatever
process is listening on 8080.
`start-frontend.cmd` runs `npm run serve`: it serves the optimized production bundle and rebuilds it
**only when source files or `NEXT_PUBLIC_*` settings changed** since the last build, so a normal start
takes seconds. Force a rebuild with `node scripts/build-if-stale.mjs --force`.

Open http://localhost:9002 for the landing page; sign in at http://localhost:9002/login.

### Fast mode vs dev mode

| Command | Use it for | Speed |
|---|---|---|
| `start-frontend.cmd` or `npm run serve` | Using the app, demos, testing | Fast: pages are pre-compiled and minified |
| `npm run dev` | Editing frontend code (hot reload) | **Several times slower**: each page compiles on its first visit and React runs with development checks |

If the app feels slow, check you are not on `npm run dev`. The backend creates its database
indexes on start-up (see `docs/MIGRATION.md` §13), so restart it once after updating.

## Prerequisites

- **Java 21** and **Maven 3.9+** (backend)
- **Node.js 20.9+** (22.13+ recommended) and npm (frontend)
- **SQL Server 2019+** on `localhost:1433` with a database `MeterMaestroDB`
  (override with `DB_URL` / `DB_USER` / `DB_PASS`)

### SQL Server with Docker (optional)

```powershell
docker run -d --name metermaestro-sql -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD="admin@123" -p 1433:1433 mcr.microsoft.com/mssql/server:2022-latest
docker exec metermaestro-sql /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "admin@123" -C -Q "CREATE DATABASE MeterMaestroDB"
```

Start it again later with `docker start metermaestro-sql`.

**Reset the demo data**: stop the backend, then run the command below, start the backend again,
and run `npm run seed:demo`.

```powershell
docker exec metermaestro-sql /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "admin@123" -C -Q "ALTER DATABASE MeterMaestroDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE MeterMaestroDB; CREATE DATABASE MeterMaestroDB;"
```

## Sign-in accounts (created by `npm run seed:demo`, password `password`)

| Account | Role |
|---|---|
| `super@platform.com` | Platform super admin (onboards societies). Created by the backend's `demo` profile |
| `admin@soca.com` / `staff@soca.com` / `res1@soca.com` … `res5@soca.com` | Society A: Ashiana Greens |
| `admin@socb.com` / `staff@socb.com` / `res1@socb.com` / `res2@socb.com` | Society B: Palm Meadows |
| `accountant@soca.com` / `billing@soca.com` / `viewer@soca.com` | Finance portal for Ashiana Greens: accountant, billing user, read-only viewer |

The sign-in page shows shortcuts for these accounts when `NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS=true` (in the
local `.env`). Keep it `false` in production.

## Configuration

Frontend (`.env`, see `.env.example`):

| Variable | Default |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8080/api` |
| `NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS` | `false` |

Backend (environment variables): `DB_URL`, `DB_USER`, `DB_PASS`, `JWT_SECRET` (**set in production**),
`JWT_EXPIRATION`, `CORS_ALLOWED_ORIGINS`, `BOOTSTRAP_SUPER_ADMIN` (+ `_EMAIL`, `_PASSWORD`),
`API_DOCS_ENABLED`. Full list: [docs/MIGRATION.md §5](docs/MIGRATION.md#5-configuration).

## Optional: enable real integrations (environment variables, no code change)

All of these are off by default and degrade gracefully (they log instead of sending).

| Capability | Environment variables |
|-----------|------------------------|
| Online payments (Razorpay) | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| Email                       | `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` |
| SMS / WhatsApp (Twilio)     | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`, `TWILIO_WHATSAPP_FROM` |
| Web push (PWA)              | Works on localhost/HTTPS; VAPID keys are pre-set (override with `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`) |

Set these before running `start-backend.cmd` (for example, in PowerShell:
`$env:RAZORPAY_KEY_ID = "..."`). For the Razorpay webhook, point the Razorpay dashboard at
`POST /api/payments/webhook` for the `order.paid` event.

## Tests

| Command | Needs |
|---|---|
| `cd backend && mvn test` (49 tests) | Nothing; runs on in-memory H2 |
| `npm run verify` (typecheck, lint, 86 unit tests, build) | Nothing |
| `npm run test:e2e` (80 tests) | Backend + frontend running, freshly seeded database |
| `npm run demo:record` | Same, on a freshly seeded database |

Reports: `qa/playwright-report/index.html`, `qa/e2e-results.xml`, `qa/unit-results.xml`. Results
and known defects: [docs/QA-REPORT.md](docs/QA-REPORT.md).
