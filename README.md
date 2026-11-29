# MeterMaestro 2.0

Meter readings, maintenance billing, payments and community for housing societies.
It has four portals (society admin, staff, resident, and a Tally-style finance and accounting
portal) plus a platform super-admin, and it is multi-tenant by society.

| | |
|---|---|
| Frontend | Next.js 16 · React 19 · TypeScript (strict) · Tailwind CSS 4 · Radix UI · TanStack Query · zod |
| Backend | Spring Boot 4.2 · Java 21 · Spring Security 7 (JWT) · Hibernate 7 · SQL Server |
| Quality | 49 backend tests · 86 unit tests · 80 Playwright E2E tests (incl. axe-core WCAG 2.1 AA) |

## Get started

```bash
# 1. Database: SQL Server on localhost:1433 with an empty MeterMaestroDB (Docker command in RUN.md)
# 2. Backend (demo profile creates the platform super-admin)
start-backend.cmd                 # or: cd backend && mvn spring-boot:run -Dspring-boot.run.profiles=demo
# 3. Frontend
start-frontend.cmd                # or: npm install && npm run build && npm run start
# 4. Demo data (once, on an empty database)
npm run seed:demo
```

Open http://localhost:9002 and sign in as `admin@soca.com`, `staff@soca.com` or `res1@soca.com`
(password `password`); finance: `accountant@soca.com`, `billing@soca.com`, `viewer@soca.com`. The API reference is at http://localhost:8080/swagger-ui.html.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Frontend dev server with hot reload (port 9002) |
| `npm run build` / `npm run start` | Production build / serve |
| `npm run verify` | Typecheck, lint, unit tests and production build |
| `npm run test:e2e` | End-to-end QA suite (needs backend, frontend and seeded data) |
| `npm run demo:record` | Records the demo video and screenshots into `demo/` |
| `npm run seed:demo` | Seeds two demo societies through the API |
| `cd backend && mvn test` | Backend tests (H2, no SQL Server needed) |

## Documentation

| Document | For |
|---|---|
| [RUN.md](RUN.md) | Running locally, configuration, integrations |
| [FEATURES.md](FEATURES.md) | Every feature in plain language: who uses it, where it is, what it does |
| [.claude/skills/](.claude/skills/) | Skills for future changes: society maintenance billing rules and onboarding, and the definition of done |
| [docs/MIGRATION.md](docs/MIGRATION.md) | What changed from v1, versions, deployment and rollback |
| [docs/FINANCE.md](docs/FINANCE.md) | Finance and accounting module: design, posting rules, roles, configuration, reports, API |
| [docs/MARKET-RESEARCH.md](docs/MARKET-RESEARCH.md) | Competitor review, gap analysis and the UX enhancements built from it |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Structure, data flow, adding a feature |
| [docs/UI-UX-GUIDE.md](docs/UI-UX-GUIDE.md) | Design direction, tokens, components, writing, accessibility |
| [docs/QA-REPORT.md](docs/QA-REPORT.md) | Test matrix, results, known defects |
| [demo/DEMO.md](demo/DEMO.md) | Demo video, screenshots and script |
| [docs/Requirements-and-System-Design.md](docs/Requirements-and-System-Design.md) | Original requirements and system design |

## Project layout

```
backend/            Spring Boot API (controller → service → repository, tenancy, security)
src/app/            Next.js routes (admin | staff | user), thin re-exports
src/features/       one folder per domain: api.ts + pages + components
src/components/     design system (ui/), page scaffolding (shared/), app shell (layout/)
src/lib/            API client, session, query keys, formatting, PDF
src/config/         environment, branding, navigation registry
tests/unit, tests/e2e, scripts/seed-demo.mjs, docs/, demo/, qa/ (reports)
db/legacy/          v1 SQL scripts (reference only)
```
