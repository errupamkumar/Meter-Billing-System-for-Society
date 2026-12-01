# MeterMaestro 2.0 — end-to-end migration guide

This document records what changed between MeterMaestro v1 and 2.0, why, how to run and verify 2.0,
and how to roll back. It is the single reference for developers and reviewers taking over the codebase.

| | |
|---|---|
| Scope | Backend (Spring Boot), frontend (Next.js), configuration, tooling, tests, demo data |
| Business logic | **Unchanged.** Billing, tax, ledger, tariff, tenancy, payment and notification rules behave as in v1. Defects found in those rules are documented, not altered ([QA report](QA-REPORT.md#pre-existing-defects-in-business-logic)). |
| Pre-migration copy | `../_original-backup/Meter-Billing` (420 files, taken before any change) |
| Companion docs | [FINANCE.md](FINANCE.md) · [MARKET-RESEARCH.md](MARKET-RESEARCH.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [UI-UX-GUIDE.md](UI-UX-GUIDE.md) · [QA-REPORT.md](QA-REPORT.md) · [../RUN.md](../RUN.md) · [../demo/DEMO.md](../demo/DEMO.md) |

---

## 1. Summary

1. **Backend** moved from Spring Boot 3.2.5 to **4.2.0** (Spring Framework 7, Spring Security 7,
   Hibernate 7, Jackson 3) and every library was upgraded to match. The required source changes are
   mechanical: package moves, renamed APIs and stricter Hibernate merge semantics. The REST contract
   is unchanged, apart from one new read endpoint (`GET /api/payments`) that the v1 UI already
   called but that never existed.
2. **Frontend** was rebuilt on **Next.js 16 / React 19 / Tailwind 4** as a feature-modular codebase.
   Every v1 screen and flow is kept, with the same URLs, the same API calls and the same rules. The
   interface follows the *unslop* design direction (restrained, professional, no AI-template look).
3. **Defects** found in v1 were fixed where they were UI or wiring bugs (crashes, wrong endpoints,
   mock data, lost fields). Defects inside business rules were documented and left as they are.
4. **Quality gates** were added: TypeScript strict, ESLint 9, 86 unit tests, 49 backend tests,
   80 end-to-end tests against the real stack (including axe-core WCAG 2.1 AA checks), a demo data
   seeder and a recorded demo.

---

## 2. Version matrix

### Backend (`backend/pom.xml`)

| Component | v1 | 2.0 | Notes |
|---|---|---|---|
| Spring Boot | 3.2.5 | **4.2.0** | Modular starters (`spring-boot-starter-webmvc`, `…-webmvc-test`, `…-security-test`, `…-resttestclient`) |
| Java | 21 | 21 | `maven-compiler-plugin` now uses `<release>` |
| Spring Security | 6.2 | 7.x | `EndpointRequest` moved package |
| Hibernate ORM | 6.4 | 7.x | Stricter `merge` of entities that carry a client-supplied id |
| Jackson | 2.x | **3.x** (`tools.jackson`) | `JsonMapper.builder()`, unchecked `JacksonException` |
| jjwt | 0.11.5 | **0.13.0** | New builder/parser API; HS256 pinned explicitly |
| MapStruct | 1.5.5.Final | 1.6.3 | |
| Lombok | 1.18.30 | 1.18.48 | |
| springdoc-openapi | — | **3.2.1** | New: OpenAPI 3.1 at `/v3/api-docs`, Swagger UI at `/swagger-ui.html` (95 paths) |
| web-push | 5.1.1 | 5.1.1 | Kept: 5.1.2 moves `httpasyncclient`/`jose4j` to runtime scope and breaks compilation |
| BouncyCastle (`bcprov-jdk18on`) | 1.78.1 | 1.87 | |
| Twilio | 10.1.5 | 13.2.1 | |
| Razorpay | 1.4.8 | 1.4.10 | |
| Artifact version | 0.0.1-SNAPSHOT | 1.0.0 | Jar: `target/metermestro-backend-1.0.0.jar` |

### Frontend (`package.json`)

| Component | v1 | 2.0 | Notes |
|---|---|---|---|
| Next.js | 15.2.3 | **16.4.6** | Turbopack build; `next lint` removed upstream, so ESLint runs directly |
| React / React DOM | 18.3 | **19.3** | React 19 hooks lint rules (`set-state-in-effect`) enforced |
| Tailwind CSS | 3.4 (JS config) | **4.3** (CSS-first `@theme`) | `tailwind.config.ts` deleted; tokens live in `src/app/globals.css` |
| Radix UI | 21 separate `@radix-ui/react-*` packages | `radix-ui` 1.8 (single package) | `Slot.Root`, `Dialog.Root`… namespaces |
| lucide-react | 0.475 | 1.81 | Renamed icons, e.g. `Loader2` → `LoaderCircle`, `AlertTriangle` → `TriangleExclamationPoint` |
| zod | 3.24 | **4.6** | `{ error: … }` replaces `required_error` |
| react-hook-form / resolvers | 7.54 / 4.1 | 7.92 / 7.0 | |
| TanStack Query | 5.66 | 5.108 | Central query-key registry |
| axios | 1.7 | 1.21 | |
| recharts | 2.15 | 3.11 | |
| PDF export | html2pdf.js 0.10 | **html2canvas-pro 2.6 + jsPDF 4.2** | html2pdf could not render Tailwind 4 `oklab()` colours |
| Toasts | Radix toast (hand-rolled) | sonner 2 | |
| Fonts | system | Geist / Geist Mono | |
| TypeScript | 5 (errors ignored in build) | 5.9.3 strict (build fails on errors) | TS 7 skipped: ecosystem not ready |
| Linting | none | ESLint 9 flat config (`eslint-config-next` 16) | |
| Unit tests | none | vitest 5 + Testing Library + jsdom 28 | jsdom 28 because 31 needs Node ≥ 22.13 |
| E2E tests | none | Playwright 1.65 + @axe-core/playwright 4.14 | |
| Removed | `firebase`, `genkit`, `@genkit-ai/*`, `@tanstack-query-firebase/react`, `patch-package`, `react-day-picker`, `tailwindcss-animate`, unused Radix packages | — | Firebase/Genkit were scaffolding with no runtime use (`src/ai/ai-instance.ts` only) |

### Runtime

| | Minimum | Tested with |
|---|---|---|
| Java | 21 | 21.0.8 |
| Maven | 3.9 | 3.9 |
| Node.js | 20.9 | 22.12 (22.13+ recommended) |
| SQL Server | 2019 | 2022 (Docker image `mcr.microsoft.com/mssql/server:2022-latest`) |

---

## 3. Backend changes

### 3.1 Framework migration (no behaviour change)

| Area | File(s) | Change |
|---|---|---|
| Build | `pom.xml` | Parent 4.2.0; modular starters; test starters for MockMvc, security and `TestRestTemplate` (`spring-boot-resttestclient` + `spring-boot-starter-restclient`); H2 for tests |
| JWT | `security/JwtUtil.java`, `security/JwtRequestFilter.java` | jjwt 0.13: `Jwts.parser().verifyWith(key).build().parseSignedClaims(t).getPayload()`; builder `.subject/.issuedAt/.expiration/.signWith(key, Jwts.SIG.HS256)`; key bytes read as UTF-8; `io.jsonwebtoken.security.SignatureException` |
| JSON | `service/SseNotificationService.java`, `service/notification/WebPushService.java` | Jackson 3 `JsonMapper.builder().build()`; catch `JacksonException` |
| Security | `config/SecurityConfig.java` | `EndpointRequest` from `org.springframework.boot.security.autoconfigure.actuate.web.servlet`; Swagger/OpenAPI paths permitted; CORS origins read from `app.cors.allowed-origins` (exact origins and wildcard patterns handled separately) |
| Logging | `logging/RequestLoggingFilter.java` | `new ContentCachingRequestWrapper(request, 16 * 1024)` (constructor now requires a limit) |
| Entities | `model/Payment.java` | Removed `@Temporal` from a `LocalDateTime` field (not allowed in Hibernate 7) |
| Config | `application.properties` | Removed the explicit SQL Server dialect (auto-detected); `spring.jpa.open-in-view=true` made explicit (see 3.4) |
| Tests | `CrossTenantIsolationIntegrationTest` | `@AutoConfigureTestRestTemplate` and the new `TestRestTemplate` package; tests run on H2 (`src/test/resources/config/application.properties`, `spring.sql.init.mode=never` so the legacy SQL Server `data.sql` is not executed) |

### 3.2 Fixes required by Hibernate 7

Hibernate 7 rejects `merge()` of a new entity that has a non-null id it cannot find. The v1 UI sends
`"id": ""` when creating companies and buildings, so v1 code on Hibernate 7 answered **500**.

* `RealEstateCompanyController#create` → `company.setId(null)` before saving.
* `BuildingService#create` → `building.setId(null)` before saving.
* Regression test: `BillingPaymentFlowIntegrationTest#createIgnoresClientSuppliedIds`.

This restores v1 behaviour: create always creates, and the server assigns the id.

### 3.3 Additions (contract-compatible)

| Addition | Why |
|---|---|
| `GET /api/payments` (ADMIN, STAFF) with filters `residentUserId`, `recordedByUserId`, `paymentMode`, `billId`, `from`, `to` and paging (default 10, `paymentDate DESC`) — `PaymentSearchCriteria`, `PaymentSpecifications`, `PaymentRepository extends JpaSpecificationExecutor` | The v1 Transactions page called this URL, but it did not exist, so the page was always empty. Read-only; no rule changed. |
| `UserDashboardDto.unitId` | The resident dashboard needs the unit to load its readings. Additive field. |
| `bootstrap/SuperAdminBootstrap` (`app.bootstrap.super-admin.enabled`, off by default; on in the `demo` profile) | Creates the platform super-admin on an empty database so societies can be onboarded through the API. v1 relied on a SQL script. |
| `application-demo.properties` | Local demo/QA profile. |
| springdoc OpenAPI + Swagger UI (`API_DOCS_ENABLED`, default on) | Self-describing API; linked from the Integrations page. |

### 3.4 Defect fixed during QA: live notifications (SSE)

`RequestLoggingFilter` wrapped every response in a `ContentCachingResponseWrapper`. On the
`/api/notifications/stream` endpoint this buffered the event stream and closed each connection after
its first event. Browsers reconnected in a loop, emitters leaked, and requests stalled under load.
The filter now passes event streams through unwrapped (URI ends with `/notifications/stream`, or
`Accept: text/event-stream`). Regression test: `RequestLoggingFilterTest` (3 tests). Verified with
`curl`: chunked transfer, live `new_notification` events.

### 3.5 Things that deliberately did not change

* Entity model, table names (snake_case physical naming), DTO shapes, enum values, status flows.
* Spring Data `Page` JSON (the frontend reads the same `content/totalElements/…` shape; it also
  accepts the `VIA_DTO` shape in case that setting is adopted later).
* Multi-tenancy: the Hibernate `tenantFilter` is enabled on the open-in-view `EntityManager`, and
  `TenantEntityListener` stamps `societyId`. **`spring.jpa.open-in-view` must stay `true`**: turning it
  off disables tenant filtering for controller-level reads.
* Billing calculation, GST split, bill numbering, ledger posting, slab tariffs, late fees, payment
  verification (Razorpay signature), notification fan-out rules.

---

## 4. Frontend changes

### 4.1 Why a rebuild rather than an in-place upgrade

v1 had pages of up to 550–700 lines, each with its own copy of fetching, forms, tables, toasts, status
labels and date handling. TypeScript errors were ignored at build time, and several pages crashed or
called endpoints that did not exist. An in-place upgrade would have carried all of that forward. 2.0
keeps every route, flow and API call and rebuilds them on shared modules. The result is about 11.5k
lines (tests and the seeder included) against v1's 17.5k, with strict types and lint passing.

### 4.2 Structure

```
src/
  app/                 Next.js routes. Each page.tsx is a one-line re-export of a feature page.
  config/              env.ts (API base URL, flags) · site.ts (company/brand) · navigation.ts (portal menus)
  lib/                 api/ (axios client, errors, paging, CRUD factory) · auth/session.ts · query.ts
                       (query keys, useAppMutation) · format.ts · notify.ts · pdf.ts · utils.ts
  components/ui/       Design-system primitives (button, input, select, dialog, menu, form fields…)
  components/shared/   Page scaffolding (PageHeader, EmptyState, DataTable, ConfirmDialog, StatusBadge…)
  components/layout/   AppShell (sidebar, top bar, guard, live notifications), theme
  features/<domain>/   api.ts (typed endpoints + hooks) and the domain's pages and components
  types/api.ts         DTO types matching the live backend contract
```

Details and the "add a feature" walkthrough: [ARCHITECTURE.md](ARCHITECTURE.md).

### 4.3 Route map (unchanged URLs)

| Portal | Routes |
|---|---|
| Public | `/` (sign in) |
| Admin (`ADMIN`, plus `SUPER_ADMIN` account role) | `/admin/dashboard`, `companies`, `complexes`, `buildings`, `units`, `users`, `residents`, `residents/[residentId]`, `meters`, `readings` *(new)*, `collections` *(new)*, `billing`, `transactions`, `notifications`, `support` *(new)*, `settings`, `society-config`, `api-integration`, `societies` *(new, super-admin only)* |
| Staff | `/staff/dashboard`, `reading-round` *(new)*, `collections` *(new)*, `enter-reading`, `view-readings`, `generate-bills`, `monthly-bill-generation`, `bookings`, `support`, `broadcast`, `notifications` |
| Resident | `/user/dashboard`, `bills`, `payment`, `ledger`, `history`, `bookings`, `community`, `support`, `notifications` |

New routes expose screens that v1 linked to but never built (`/admin/readings`, `/admin/support`),
plus the society-onboarding screen behind an endpoint v1 already had (`/admin/societies`).

### 4.4 Session compatibility

The session keeps the **v1 `localStorage` keys** (`authToken`, `userRole`, `userId`, …), so users signed in on v1
stay signed in after deployment. 2.0 also stores the full identity (name, email, account role, society).
The literal strings `"undefined"`/`"null"` that v1 sometimes wrote are treated as empty.

### 4.5 v1 frontend defects fixed

| # | Screen | v1 behaviour | 2.0 |
|---|---|---|---|
| F-01 | Resident statement | Crashed on load | Renders debits, credits and running balance |
| F-02 | Notifications pages | Crashed (`CardFooter` not imported) | Inbox with mark-read / mark-all-read |
| F-03 | Admin notifications "recently sent" | Showed the admin's own inbox under a misleading title | Labelled as inbox (the endpoint returns received items) |
| F-04 | Resident dashboard | Wrong due date; fake "account summary" | Real current bill, due date, latest reading, usage chart |
| F-05 | Meters | Type and last-reading date columns always blank | Populated from the DTO fields |
| F-06 | Billing settings | Saving reset two of the six fields to 0 | All six fields round-trip |
| F-07 | Bill items | Sent `isTaxable`; API reads `taxable`, so the GST flag never saved | Uses `taxable` |
| F-08 | Integrations — API keys | Browser-only mock, keys never reached the server | Real create / list / revoke against `/api/admin/api-keys` |
| F-09 | Integrations — Salesforce | Wrong field names, settings never saved | `clientId` / `clientSecret` as the API expects |
| F-10 | Transactions | Called a non-existent endpoint | Server-side search with filters and paging (3.3) |
| F-11 | Monthly run | Mock implementation | Calls `POST /api/monthly-billing/generate-for-complex`; owner-less units excluded with an explanation |
| F-12 | Bill document | Hard-coded "ashiana" logo text; fake account summary | Company and society data from the bill; amount in words from the backend |
| F-13 | Resident bills | "Download not implemented" alert | PDF export (multi-page) and print |
| F-14 | Navigation | Dead links, and every role's bell went to `/user/notifications` | Registry-driven menus; each portal has its own inbox |
| F-15 | Lists | Raw UUIDs as names (residents, authors, bookings) | Names and unit numbers; IDs shown as short mono tags only where useful |
| F-16 | Support desk | Staff saw an "Assign" action that returned 403 | Assign shown to admins only |
| F-17 | Readings | `?flagged=true` link ignored | Opens pre-filtered |
| F-18 | Units → residents dialog | Showed stale data after changes | Reads the live unit |
| F-19 | API client | Some calls used a double `/api/api` prefix | One client, one base URL |
| F-20 | Staff notifications | "Specific resident" list always empty (staff get 403 on `/users`) | Residents listed from units, which staff can read |
| F-21 | Login | Remote logo URL returned 404 | Local brand mark; demo-account shortcuts behind a flag |

### 4.6 UI/UX

Applies the [unslop](https://github.com/heydamir/unslop) rules: graphite neutral ramp, a single teal
accent, hairline borders, a 4 px spacing grid, one easing curve, sentence-case copy without
exclamation marks, no gradients, glows or emoji, quiet status dots, mono ID tags, one accent per
chart, honest empty states, and full keyboard and screen-reader support. Light and dark themes.
See [UI-UX-GUIDE.md](UI-UX-GUIDE.md) and `demo/screenshots/`.

---

## 5. Configuration

### Backend (environment variables; defaults in `application.properties`)

| Variable | Default | Purpose |
|---|---|---|
| `DB_URL` / `DB_USER` / `DB_PASS` | `jdbc:sqlserver://localhost:1433;databaseName=MeterMaestroDB;…` / `sa` / `admin@123` | Database |
| `JWT_SECRET` / `JWT_EXPIRATION` | dev secret / 86400000 | **Set a strong secret (≥ 32 bytes) in production** |
| `CORS_ALLOWED_ORIGINS` | localhost:9002, :3000, :6000, cloud workstations | Comma-separated; `*` patterns allowed |
| `BOOTSTRAP_SUPER_ADMIN` (+ `_EMAIL`, `_PASSWORD`) | `false` | Create the platform super-admin on start |
| `API_DOCS_ENABLED` | `true` | OpenAPI + Swagger UI. Consider `false` in production |
| `RAZORPAY_*`, `MAIL_*`, `TWILIO_*`, `VAPID_*` | empty / dev keys | Optional integrations; each degrades gracefully when unset |
| Profile `demo` | — | Turns on the super-admin bootstrap |

### Frontend (`.env`, see `.env.example`)

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8080/api` | Backend base URL (one place) |
| `NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS` | `false` (`true` in the local `.env`) | Shows demo-account shortcuts on the sign-in page. **Keep `false` in production.** |

Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`,
`Permissions-Policy`) are set in `next.config.ts`.

---

## 6. Database

* Schema: managed by Hibernate `ddl-auto=update`, as in v1. 2.0 adds **no tables or columns**, so an
  existing v1 database works unchanged and can be pointed at directly.
* Legacy SQL seed scripts moved to `db/legacy/` for reference. They are not run automatically.
* Demo data: `npm run seed:demo` (`scripts/seed-demo.mjs`) builds two societies through the public
  API (Ashiana Greens and Palm Meadows), so the data always matches current business rules.

Fresh demo database (Docker):

```powershell
docker run -d --name metermaestro-sql -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD="admin@123" -p 1433:1433 mcr.microsoft.com/mssql/server:2022-latest
docker exec metermaestro-sql /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "admin@123" -C -Q "CREATE DATABASE MeterMaestroDB"
```

Reset (drops all data):

```powershell
docker exec metermaestro-sql /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "admin@123" -C -Q "ALTER DATABASE MeterMaestroDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE MeterMaestroDB; CREATE DATABASE MeterMaestroDB;"
```

---

## 7. Deployment runbook

1. **Back up** the production database and the deployed v1 artefacts.
2. **Backend:** `cd backend && mvn -q clean package` → deploy `target/metermestro-backend-1.0.0.jar`
   with Java 21. Set `JWT_SECRET`, `DB_*`, `CORS_ALLOWED_ORIGINS` (and `API_DOCS_ENABLED=false` if
   the API docs should not be public). Health: `GET /actuator/health` → `{"status":"UP"}`.
3. **Frontend:** set `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS=false`, then
   `npm ci && npm run build && npm run start` (port 9002). `NEXT_PUBLIC_*` values are inlined at
   build time, so rebuild after changing them.
4. **Smoke test:** sign in as each role; open a bill and download the PDF; record a reading; send a
   notification and watch it arrive live in a resident session.
5. Signed-in v1 users keep their sessions (4.4).

### Rollback

No schema or data migration is involved, so rollback is a redeploy:

1. Stop 2.0, then redeploy the v1 jar and frontend build (or rebuild from `../_original-backup/Meter-Billing`).
2. Restore the database backup only if 2.0 wrote data you want to discard. Data written by 2.0 is
   v1-compatible, because the same entities and rules apply.

---

## 8. Verification

| Gate | Command | Result (27 Nov 2026) |
|---|---|---|
| Backend unit + integration | `cd backend && mvn test` | **49 / 49 pass** (11 classes) |
| Frontend types | `npm run typecheck` | clean |
| Frontend lint | `npm run lint` | clean |
| Frontend unit | `npm test` | **86 / 86 pass** |
| Production build | `npm run build` | all routes compiled, no type or lint errors |
| End-to-end (real stack, fresh seed) | `npm run test:e2e` | **80 / 80 pass**, 0 flaky |
| Accessibility | E2E `A11Y-01…04` (axe-core, WCAG 2.1 A/AA) | 0 serious/critical violations |
| Demo | `npm run demo:record` | walkthrough video + 72 screenshots |

Full matrix, defects and evidence: [QA-REPORT.md](QA-REPORT.md).

---

## 9. UX update after the market review

A review of Indian society apps (ADDA, MyGate, NoBrokerHood, ApnaComplex), property-management
portals (AppFolio, Buildium) and utility meter-reading tools led to ten enhancements. All of them use
endpoints the backend already had, so no business rule changed. Full findings, gap analysis and
sources: [MARKET-RESEARCH.md](MARKET-RESEARCH.md).

| Added | Where |
|---|---|
| Collections board, record office payments, payment reminders | `/admin/collections`, `/staff/collections` |
| Receipts (print/PDF) | Resident *Pay* history, admin *Transactions* |
| Reading round (route-ordered bulk entry with progress) | `/staff/reading-round` |
| Command palette (Ctrl/⌘ + K) | All portals |
| Bottom tab bar on phones | Resident and staff portals |
| Notification channel preferences | Notifications page, all portals |
| CSV export | Collections, Transactions, Readings |

New code: `src/features/collections/`, `src/features/readings/{round.ts,reading-round-page.tsx}`,
`src/features/payments/{record-payment-dialog.tsx,receipt.tsx}`,
`src/features/notifications/channel-preferences.tsx`, `src/components/layout/command-palette.tsx`,
`src/components/shared/export-button.tsx`, `src/lib/{commands.ts,csv.ts}`; `mobileTabs` in
`src/config/navigation.ts`. Tests: `tests/unit/enhancements.test.ts` (17) and
`tests/e2e/06-enhancements.spec.ts` (10).

## 10. Finance and accounting module

Added after the migration, as a new module (it does not change existing business rules). Full guide:
[FINANCE.md](FINANCE.md).

| Change | Detail |
|---|---|
| New roles | `ACCOUNTANT`, `BILLING_USER`, `VIEWER` (`User.Role`; `CreateUserDto`/`UpdateUserDto` accept them). Login returns portal role `finance` |
| New portal | `/finance` (dashboard, invoices, expenses, customers and vendors, receivables, payables, vouchers and day book, chart of accounts, ledger, financial statements, daily/monthly/yearly, expense and invoice reports, settings). Society admins open it from *Finance → Finance and accounts* |
| New module flag | `FeatureKey.ACCOUNTING` (*Society → Modules → Finance and accounting*) |
| New tables | `fin_account`, `fin_voucher`, `fin_voucher_line`, `fin_party`, `fin_invoice`, `fin_invoice_line`, `fin_expense`, `fin_settlement`, `fin_settings`, `fin_role_permission`, `fin_sequence`. No existing table changes |
| New API | `/api/finance/**`, every endpoint permission-checked |
| Integration with billing | Maintenance bills and payments are posted to the books by an idempotent sync; billing code is unchanged |
| Rollback | Remove the finance package and routes, and drop the `fin_*` tables; nothing else depends on them |

## 11. Configurable maintenance billing and security hardening (November 2026)

Maintenance billing can now reproduce any society's bill from **configuration**: charge heads, unit
charges, and *Bill format and rules*. The reference is a real client bill: 77 + 231 + 1200 + 0 +
120 + 28 interest + 1628 outstanding = 3284, "Rupees Three Thousand Two Hundred Eighty-Four Only",
bill no. `139/26-27`. All money and billing screens now have a single home in the finance portal.
Domain guide: `.claude/skills/society-maintenance-billing/SKILL.md`. User guide: `FEATURES.md`.

### 11.1 Schema (created by `ddl-auto=update`; one constraint replaced at start-up)

| Change | Detail |
|---|---|
| New table `billing_profile` | One row per society: numbering, bill and due dates, interest method, rate, grace, label and rounding, GST, line and total rounding, layout, printed text, limits. No row means defaults |
| New table `unit_charge_override` | `(society_id, unit_id, bill_item_config_id)` unique: amount or exemption per unit and head |
| `bill_item_config` + `rate_period`, `applicability`, `base_config_id` | Null means monthly and all units (the old behaviour). New basis `PERCENT_OF_HEAD` |
| `bill` + `round_off`, `interest_label` | Null or 0 for existing bills |
| `bill.bill_number` uniqueness | Was unique across the whole database; now `uk_bill_society_number (societyId, billNumber)`. `SchemaUpgradeRunner` drops the old single-column constraint on SQL Server at start-up |

### 11.2 Behaviour (defaults keep the old results)

| Area | Before | Now |
|---|---|---|
| Bill number | `ARG/<FY>/<unit>-<n>`, *n* = bills in the month + 1, could collide (D-06) | The default format `{PREFIX}/{FY}/{UNIT}-{SEQ}` with prefix `ARG` and 4 digits prints the same style. `{SEQ}` is a locked per-society counter, so numbers never collide (**D-06 fixed**). Fully configurable |
| Amount in words | Digits (`Rupees 6355 Only`) | Words, Indian system (`Rupees Six Thousand Three Hundred Fifty-Five Only`) |
| Interest | Late-fee % of dues | Same by default (`FLAT_PERCENT`); also annual rate monthly or daily, fixed amount, grace days, rounding, label |
| GST | Always applied to taxable heads | Same by default; `gstApplicable=false` turns it off for the society |
| Dates | Bill dated when generated, due after N days | Same by default; optionally the 1st of the month and a fixed due day |
| Round-off | — | Optional; posted to the *Round off* account by the finance sync |

### 11.3 One home for billing (no duplicate pages)

| Old admin page | New page (old URL redirects) |
|---|---|
| `/admin/collections` | `/finance/maintenance/collections` |
| `/admin/billing` (Bill items) | `/finance/maintenance/charge-heads` |
| `/admin/transactions` | `/finance/maintenance/receipts` |
| `/admin/settings` (Billing settings) | `/finance/maintenance/bill-format` (tax, electricity and reminders are part of it) |
| — | `/finance/maintenance/generate`, `/monthly-run`, `/unit-charges`; `/finance/vouchers/{id}` (printable voucher) |

The admin menu has one *Billing and collections* link into the finance portal. The staff portal
keeps its own operational billing pages for staff accounts, which cannot enter the finance portal.

### 11.4 Permissions

There are two new finance permissions:

- `BILLING_CONFIGURE`: maintenance charges, unit charges, bill format and rules.
- `BILL_GENERATE`: generate maintenance bills.

Default holders are the Accountant (both) and the Billing user (`BILL_GENERATE`). Maintenance-billing
permissions (`FINANCE_VIEW`, `PAYMENT_RECORD`, `BILLING_CONFIGURE`, `BILL_GENERATE`) are checked
with `@perm.billing(…)`, which works even when the accounting module is off.
`/api/finance/me` returns `billingPermissions` and `accountingEnabled`.

### 11.5 Security fixes

| Gap (audit, November 2026) | Fix |
|---|---|
| `findById` bypassed the tenant filter, so a guessed id could read another society's bill, unit or payment | `TenantEntityListener` refuses another society's row on load and update, answered **404** |
| Any signed-in user could generate bills, change billing settings, and create, edit or delete companies and complexes | Role and permission guards on every such endpoint |
| Residents could read any unit's bills, payments, ledger, meter and readings, and the unit lookups | `@access.canViewBill / canViewUnit / canViewMeter / isSelfOrOffice`; lookups are office-only |
| Members could edit or delete others' posts and cancel others' bookings | Owner-or-office check |
| Unlimited password guessing | `LoginThrottle`: 5 failures per account or 20 per client in 15 minutes gives 429 with `Retry-After` (`app.security.login.*`) |
| Malformed JSON returned 500 | 400 with a readable message |

**Rollback:**

1. Restore the previous build.
2. Optionally drop `billing_profile` and `unit_charge_override`.
3. Restore a global unique constraint on `bill.bill_number` only if no two societies share a number.

## 12. Known limitations and recommended follow-ups

These are **pre-existing business-logic issues**. They were left unchanged on purpose, and each
needs a product decision before anyone fixes it (details in the QA report):

* D-01 a unit must have an OWNER to be billed · D-02 the monthly run is all-or-nothing ·
  D-04 regenerating a paid bill resets it to GENERATED · plus smaller items (D-03, D-05, D-07…D-10).
  D-06 (bill-number collisions) was fixed in §11.
* Security hardening still open: move the JWT from `localStorage` to an httpOnly cookie, and rotate
  the default VAPID keys and JWT secret. Login rate limiting was added in §11.
* Billing: arrears split by charge head, and bills in advance for a quarter, are not implemented.
  Both would be profile options.

## 13. Speed fixes and UI refresh (December 2026)

### 13.1 Why the app felt slow (measured, not guessed)

| Finding | Measured | Fix |
|---|---|---|
| The frontend was running in **dev mode** (`npm run dev`): every page compiles on first visit and React runs unminified with extra checks | Dev server on 9002 while the production build was 3 days old | `npm run serve` / `start-frontend.cmd` now serve the production build and rebuild **only when sources or `NEXT_PUBLIC_*` changed** (`scripts/build-if-stale.mjs`), so the fast mode starts in seconds |
| **Missing indexes.** SQL Server does not index foreign keys, and `ddl-auto=update` never created the indexes in the old `schema.sql` | 37 unindexed FK columns and 23 tables with an unindexed `society_id` (every query filters on it through the tenant filter) | 40 `@Index` declarations on 22 entities. Hibernate creates them at start-up on existing databases (verified on a copy) |
| **N+1 queries**: list screens ran one extra query per row | `/units` 17, `/residents` 17, `/finance/vouchers` 30 statements for 15 units / 8 vouchers, growing with every row | `hibernate.default_batch_fetch_size=64` (related rows for up to 64 parents in one `IN (…)` query) plus two explicit batch queries (`UnitResidentRepository.findWithUserByUnitIdIn / findWithUnitByUserIdIn`, chunked by `utils/Batches` under SQL Server's 2,100-parameter limit). Now 5–6 statements whatever the size |
| **Charts loaded on every dashboard**: recharts (~470 KB) blocked the first paint | Chunk analysis of the production build | Charts load lazily (`next/dynamic`, box keeps its height) |
| **`zod` (~160 KB) on the sign-in page** for a two-field form | Chunk analysis | A tiny local validator on `/login`, same messages |
| Reports without a required date returned **500** | `GET /finance/reports/trial-balance` without `asOf` | `MissingServletRequestParameterException` → 400 "The 'asOf' parameter is required." |

### 13.2 Behaviour changes

* **Sign-in moved to `/login`.** `/` is now the public landing page. Signed-out users, expired
  sessions and sign-out go to `/login`; `/login` sends signed-in users to their portal; the PWA starts
  at `/login`. Bookmarks to `/` still work (the landing page has a *Sign in* / *Open your dashboard*
  button).
* Residents list and unit lookup return the same data as before; the "primary resident" rule
  (owner first, else the first linked resident, else "Vacant") is unchanged and now deterministic
  (links ordered by id).
* No API contract, permission or billing calculation changed.

### 13.3 Schema (created by `ddl-auto=update`, nothing dropped)

New non-unique indexes: `idx_bill_unit`, `idx_bill_start_reading`, `idx_bill_end_reading`,
`idx_bill_line_bill`, `idx_meter_{society,unit,building,complex}`, `idx_reading_society_date`,
`idx_reading_meter_date`, `idx_payment_{society,bill,user}`, `idx_ledger_{society,unit,user,bill,payment}`,
`idx_unit_{society,building}`, `idx_building_{society,complex}`, `idx_unit_resident_user`,
`idx_notification_society`, `idx_notification_status_user`, `idx_ticket_{society,resident,staff}`,
`idx_ticket_comment_ticket`, `idx_user_society`, `idx_booking_society`, `idx_post_society`,
`idx_post_comment_society`, `idx_fin_invoice_party`, `idx_fin_invoice_line_{invoice,account}`,
`idx_fin_expense_{party,account}`, `idx_fin_settlement_{society,account}`, `idx_fin_voucher_line_voucher`.
Creating them takes seconds on a society-sized database; on a very large one, create them in a
maintenance window first (same names) and the start-up step becomes a no-op.

### 13.4 UI refresh

Dashboard-template layout on the existing Tailwind 4 + Radix stack (no new UI library, so no extra
JavaScript): collapsible sidebar with portal switcher and user card, breadcrumb top bar, KPI cards
with trend chips and sparklines from real data, tinted status chips, cooler surfaces and a deep-navy
dark theme. Details and rules: [UI-UX-GUIDE.md](UI-UX-GUIDE.md).
