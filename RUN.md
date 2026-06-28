# Running MeterMaestro

## Quick start (Windows)

Double-click, or run from a terminal:

| Script | Starts | URL |
|--------|--------|-----|
| `start-backend.cmd`  | Spring Boot backend | http://localhost:8080 |
| `start-frontend.cmd` | Next.js frontend    | http://localhost:9002 |
| `start-all.cmd`      | both (separate windows) | — |

`start-backend.cmd` first frees port 8080 if a previous run is stuck.
`start-frontend.cmd` runs `npm install` automatically on the first run.

## Prerequisites
- **Java 21** and **Maven** (backend)
- **Node.js** (frontend)
- **SQL Server** running on `localhost:1433`, database `MeterMaestroDB`
  (overridable via `DB_URL` / `DB_USER` / `DB_PASS`)

## Login accounts (seeded, password = `password`)
- `super@platform.com` — platform super-admin (onboard societies)
- `admin@soca.com` / `staff@soca.com` / `res1@soca.com` — Society A (Ashiana Greens)
- `admin@socb.com` / `staff@socb.com` / `res1@socb.com` — Society B (Palm Meadows)
- `admin@gv.com` — Green Valley (created via the onboarding API)

## Optional: enable real integrations (env vars — no code change)
All of these are off by default and degrade gracefully (log instead of send).

| Capability | Environment variables |
|-----------|------------------------|
| Online payments (Razorpay) | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| Email                       | `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` |
| SMS / WhatsApp (Twilio)     | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`, `TWILIO_WHATSAPP_FROM` |
| Web push (PWA)              | works on localhost/HTTPS; VAPID keys are pre-set (override with `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`) |

Set these in the environment before running `start-backend.cmd` (e.g. in PowerShell:
`$env:RAZORPAY_KEY_ID = "..."`). For the Razorpay webhook, point the Razorpay dashboard at
`POST /api/payments/webhook` for the `order.paid` event.

## Tests
From `backend/`: `mvn test` (27 tests, includes the cross-tenant isolation integration test —
requires SQL Server up).
