# MeterMaestro 2.0 — architecture

How the system is put together and how to extend it without touching unrelated code.

## 1. System overview

```
Browser (Next.js 16, React 19)                       Spring Boot 4.2 (Java 21)                 SQL Server
┌──────────────────────────────────┐   REST /api/*   ┌──────────────────────────────────┐  JPA  ┌──────────────┐
│ app/  routes (admin|staff|user)  │ ──────────────▶ │ controller → service → repository│ ────▶ │ MeterMaestro │
│ features/* (pages + api hooks)   │   JWT Bearer    │ security (JWT filter, @PreAuthorize)│     │ DB (shared,  │
│ components/ (design system)      │ ◀────────────── │ tenancy (Hibernate tenantFilter) │       │ per-society  │
│ lib/ (api client, query, session)│   SSE stream    │ notifications (SSE, push, mail,  │       │ rows)        │
└──────────────────────────────────┘ ◀════════════── │ SMS/WhatsApp), payments (Razorpay)│       └──────────────┘
                                                     └──────────────────────────────────┘
```

* **Four portals, one app.** `/admin`, `/staff`, `/user` and `/finance` share one shell (`AppShell`); society admins may also open `/finance`. The
  shell guards the route by role, renders the role's navigation and opens the live notification stream.
* **Multi-tenant by society.** Each request runs with the caller's `societyId`. Hibernate's
  `tenantFilter` limits every read, and `TenantEntityListener` stamps every write. The platform
  super-admin onboards societies.
* **Stateless auth.** `POST /api/auth/login` returns a JWT (HS256). The frontend keeps it in
  `localStorage` (v1 keys, for session continuity) and the axios client attaches it. A 401 clears
  the session and returns the user to sign-in.

## 2. Frontend

### 2.1 Layers

| Layer | Folder | Rule |
|---|---|---|
| Routes | `src/app/` | No logic. Each `page.tsx` re-exports a feature page; portal `layout.tsx` wraps it in `AppShell` with the role. |
| Features | `src/features/<domain>/` | Everything for one domain: `api.ts` (typed endpoints + TanStack Query hooks), pages, domain components, pure helpers. A feature imports from `lib`, `components` and `config`, and imports another feature only through that feature's `api.ts`. |
| Shared UI | `src/components/ui/` | Design-system primitives, with no knowledge of the domain. |
| Page scaffolding | `src/components/shared/` | PageHeader, Section, Stat, EmptyState, ErrorState, DataTable, Pagination, ConfirmDialog, FormDialog, RowActions, StatusBadge with status maps. |
| Shell | `src/components/layout/` | AppShell, sidebar, notification bell, theme. |
| Platform | `src/lib/` | HTTP client and error mapping, paging, CRUD factory, session, query keys and the mutation helper, formatting, notifications, PDF export. |
| Configuration | `src/config/` | `env.ts` (runtime settings), `site.ts` (company/brand), `navigation.ts` (portal menus). |
| Contracts | `src/types/api.ts` | DTO types matching the live backend. Update them when the API changes. |

### 2.2 Data flow

```
page component
  └─ useXxx() hook from features/<domain>/api.ts      (useQuery with a key from lib/query.ts `keys`)
       └─ xxxApi.list()/get()/create()…                (createResource('/things') or hand-written calls)
            └─ lib/api/client.ts (axios, base URL, JWT, 401 handling)
mutations
  └─ useAppMutation({ mutationFn, success, error, invalidate })
       → shows a success/error toast (server message via lib/api/errors.ts) and invalidates the listed keys
```

* **Query keys** live in one registry (`keys` in `lib/query.ts`), so invalidation after a write stays
  consistent across features. Example: generating a bill refreshes the resident's bills and both dashboards.
* **Errors** go through `getErrorMessage()`, which reads Spring's `ErrorResponse`, field-validation
  errors, plain-text bodies and network failures. 403 becomes a permission message.
* **Paging**: `normalizePage()` accepts Spring Data's `Page` JSON (and the `VIA_DTO` shape).
* **Forms**: zod schema + react-hook-form + the field helpers in `components/ui/form.tsx`
  (`TextField`, `NumberField`, `SelectField`, `SwitchField`…). They handle the label, the required
  marker, help text, the error and ARIA attributes.
* **Session**: `useSession()` (built on `useSyncExternalStore`) reads the stored identity; `saveSession()` / `clearSession()` write it.
* **Live updates**: `features/notifications/live.ts` opens `GET /api/notifications/stream?token=…`
  (SSE), relies on the browser's built-in reconnection, shows a toast and refreshes the bell and inbox queries on `new_notification`.
  Web push subscribes on request.

### 2.3 Navigation and feature flags

`src/config/navigation.ts` declares each portal's groups and items:

```ts
{ href: '/staff/bookings', label: 'Bookings', icon: CalendarCheck, feature: 'BOOKINGS' }
{ href: '/admin/societies', label: 'Societies', icon: Globe, accountRoles: ['SUPER_ADMIN'] }
```

* `feature` hides the item when the society turns that module off (`/api/society/features`, managed
  on *Society → Modules*).
* `accountRoles` limits the item to specific account roles.
* Empty groups disappear, and `isActive()` highlights the current route.

### 2.4 Customisation points

| To change | Edit |
|---|---|
| API URL, demo shortcuts | `.env` (`NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS`) |
| Company name, product name, logo | `src/config/site.ts` |
| Colours, radii, fonts, motion | tokens in `src/app/globals.css` (see [UI-UX-GUIDE.md](UI-UX-GUIDE.md)) |
| Menus per portal, phone tab bar (`mobileTabs`) | `src/config/navigation.ts` |
| Command-palette quick actions per role | `ACTIONS` in `src/components/layout/command-palette.tsx` |
| Status labels and tones (bill, ticket, booking, account) | `src/components/shared/status.tsx` |
| Currency/date formats | `src/lib/format.ts` |
| Bill document layout | `src/features/billing/bill-document.tsx` |
| Per-society modules and branding | at runtime, *Admin → Society* |

## 3. Adding a feature (worked example)

The **Societies** screen (`/admin/societies`) was added in 2.0 for an endpoint v1 already had
(`GET/POST /api/platform/societies`). It touches four files and nothing else.

1. **Types**: add the DTOs to `src/types/api.ts` (`Society`, `OnboardSocietyRequest`).
2. **Query key**: add `societies: ['platform', 'societies']` to `keys` in `src/lib/query.ts`.
3. **Feature page**: `src/features/platform/societies-page.tsx`
   ```ts
   const platformApi = {
     list: async () => (await api.get<Society[]>('/platform/societies')).data,
     onboard: async (b: OnboardSocietyRequest) => (await api.post('/platform/societies', b)).data,
   };
   const societies = useQuery({ queryKey: keys.societies, queryFn: platformApi.list });
   const onboard = useAppMutation({
     mutationFn: platformApi.onboard,
     success: (_d, v) => `${v.societyName} onboarded`,
     error: 'Could not onboard the society',
     invalidate: [keys.societies, keys.dashboard.admin],
   });
   ```
   Render it with `PageHeader`, `DataTable`, `FormDialog` and the form field helpers, and you get
   loading, empty, error and validation states without extra work.
4. **Route + menu**: `src/app/admin/societies/page.tsx`
   ```ts
   export { SocietiesPage as default } from '@/features/platform/societies-page';
   ```
   and one entry in `navigation.ts` (with `accountRoles: ['SUPER_ADMIN']`).

For a standard CRUD entity, step 3 shrinks further:
`export const thingsApi = createResource<Thing, CreateThing>('/things')`. That gives you
`list/get/create/update/remove`; see `features/property/api.ts` for the `useEntityMutations` pattern.

**Checklist for a new feature:** types → api + hooks → page (shared components) → route → nav entry
(with a `feature` flag if the society can switch it off) → a unit test for any pure logic → an E2E
case in `tests/e2e/` → a line in `docs/QA-REPORT.md`.

## 4. Backend

```
com.example.metermestrobackend
  bootstrap/    SuperAdminBootstrap (opt-in)
  config/       SecurityConfig (JWT filter chain, CORS, method security), PasswordEncoderConfig
  controller/   REST endpoints (@PreAuthorize per role)
  dto/          request/response records and classes; mapper/ (MapStruct)
  exception/    GlobalExceptionHandler → ErrorResponse JSON
  logging/      RequestLoggingFilter (skips SSE streams)
  model/        JPA entities (@Filter tenantFilter, TenantEntityListener)
  repository/   Spring Data repositories; repository/spec for Specifications
  scheduler/    reminders, overdue processing
  security/     JwtUtil, JwtRequestFilter, user details
  service/      business rules: billing, ledger, tariffs, payments, notifications (channels), bookings…
  tenancy/      tenant context, filter activation, entity listener
```

### Adding a backend endpoint

1. Add the DTO under `dto/` and the controller method with `@PreAuthorize`.
2. Put the logic in a service. Entities that extend the tenant base are filtered and stamped
   automatically, so never accept `societyId` from the client.
3. For filtered lists, add a `Specification` in `repository/spec` (see `PaymentSpecifications`).
4. The OpenAPI docs update automatically at `/swagger-ui.html`.
5. Add an integration test on H2 (see `BillingPaymentFlowIntegrationTest`) and the frontend type in `src/types/api.ts`.

### Extension points already built in

* **Notification channels**: `service/notification/` holds `NotificationDispatcher` plus one `ChannelSender` per
  channel (in-app, push, email, SMS, WhatsApp), with per-user preferences in `ChannelPreferenceService`. Add a channel
  by implementing `ChannelSender`.
* **Payment gateway**: the `PaymentGateway` interface with `RazorpayPaymentGateway` and `ManualPaymentGateway`
  (`service/payment/`). Add a provider by implementing the interface.
* **API keys and Salesforce**: `/api/admin/api-keys`, `/api/integrations/salesforce/*`.
* **Society modules**: feature flags in `/api/society/features` drive both backend checks and frontend menus.

## 5. Testing layout

| Level | Location | Runs against |
|---|---|---|
| Backend unit/integration | `backend/src/test/java` | H2 (MSSQL mode), MockMvc, TestRestTemplate |
| Frontend unit | `tests/unit/*.test.ts(x)` | vitest + jsdom |
| End-to-end | `tests/e2e/0*.spec.ts` | real stack, seeded by `scripts/seed-demo.mjs` |
| Demo recording | `tests/e2e/demo.spec.ts` (project `demo`) | same, produces `demo/` |
