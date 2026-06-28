# MeterMaestro — Requirements & System Design Document

**Application:** MeterMaestro (SRM Billing / Meter-Billing)
**Document type:** Software Requirements Specification (SRS) + System Design
**Status:** As-built (reverse-engineered from source)
**Last updated:** 2026-06-28

---

## 1. Document Purpose

This document describes **what MeterMaestro does** (requirements) and **how it is built** (system design). It is written from the current state of the codebase, so it reflects the system *as implemented* rather than only the original concept. It serves three audiences:

- **Stakeholders** — to confirm the system meets the business objective.
- **New developers** — as an onboarding and architecture reference.
- **QA / operations** — as a basis for test planning and deployment.

---

## 2. Project Objective

### 2.1 Original objective (from `docs/blueprint.md`)

> Build an app to collect electric meter readings from apartments in a housing complex, with an **Admin** role to configure settings, a **Clerk/Staff** role to enter meter readings, and a **Resident** role to view/print readings and pay bills online. The app generates each month's bill, stores all data in **SQL Server**, with a **React** frontend and a **Spring Boot** backend.

### 2.2 Realized objective (current system)

MeterMaestro has grown into a **multi-tenant utility-billing platform for residential property management**. It manages the full lifecycle:

> **Onboard properties → install meters → capture readings → generate GST-compliant bills → collect payments → maintain a financial ledger → keep residents informed.**

It supports a hierarchy of **Real Estate Company → Housing Complex → Building → Unit**, distributes shared (common-area) utility costs fairly across units, and provides role-specific portals for Admins, Staff, and Residents.

---

## 3. Scope

### 3.1 In scope
- Multi-level property hierarchy management (company, complex, building, unit).
- User and resident account management with role-based access.
- Meter registry (per-unit and shared/common meters) and reading capture with anomaly flagging.
- Configurable, period-aware billing with fixed / area-based / usage-based / weighted-capacity charges.
- GST (CGST/SGST/IGST) tax computation and invoice generation with PDF export.
- Payment recording and a per-resident double-entry-style financial ledger.
- Real-time notifications (Server-Sent Events) and scheduled bill reminders.
- Support-ticket workflow between residents and staff.
- External API access via API keys, and a Salesforce CRM integration.

### 3.2 Out of scope (current state / future)
- Live online payment-gateway settlement (payment **recording** exists; the resident "pay" UI uses a card form but actual gateway capture is a placeholder/mock — `paymentGatewayEnabled` is a setting flag).
- Self-service registration and "forgot password" (login UI links are placeholders).
- Production Salesforce sync (integration uses a strategy/mock implementation).
- AI features — Genkit/Gemini dependencies are present in the frontend but not yet wired into user-facing flows.

---

## 4. Stakeholders & Actors

| Actor | Description | Portal |
|-------|-------------|--------|
| **Admin** | Property/system administrator. Configures everything, manages users, rates, integrations. | `/admin/**` |
| **Staff** (Clerk) | Operational user. Enters meter readings, generates bills, records payments, handles support. | `/staff/**` |
| **Resident** (Owner/Tenant) | End consumer. Views readings, bills, ledger; pays; raises support tickets. | `/user/**` |
| **External System** | Third-party integration authenticating via API key (`X-API-Key`). | `/api/external/**` |
| **Scheduler** (system actor) | Automated jobs — bill reminders, SSE heartbeats. | — |

---

## 5. Functional Requirements

Functional requirements are grouped by module. Each requirement notes the primary actor(s) and the backing API/endpoint.

### FR-1 Authentication & Authorization
- **FR-1.1** Users authenticate with email + password; the system returns a **JWT** (24 h default expiry). — `POST /api/auth/login`
- **FR-1.2** All API endpoints except login, CORS preflight, and public actuator health/info require a valid JWT.
- **FR-1.3** Access is governed by three roles — **ADMIN, STAFF, RESIDENT** — enforced both at the URL level (`SecurityConfig`) and the method level (`@PreAuthorize`).
- **FR-1.4** External systems may authenticate with a scoped **API key** instead of a JWT. — `X-API-Key` header.
- **FR-1.5** Because browser `EventSource` cannot send headers, the notification stream accepts the JWT as a `?token=` query parameter.

### FR-2 Property Hierarchy Management *(Admin / Staff)*
- **FR-2.1** Manage **Real Estate Companies** (name, registration no., PAN, GSTIN, SAC, logo). — `/api/housing-complexes` parent data; companies CRUD via admin UI.
- **FR-2.2** Manage **Housing Complexes** under a company (name, address, state, state code). — `/api/housing-complexes`
- **FR-2.3** Manage **Buildings** within a complex (name, type e.g. Flats/Villa, meter capacity in watts). — `/api/buildings`
- **FR-2.4** Manage **Units** within a building (number, area in sq.ft.). — `/api/units`
- **FR-2.5** Link/unlink **Residents to Units** with a relationship type (OWNER, TENANT, FAMILY_MEMBER, RESIDENT). — `/api/units/{unitId}/residents/{userId}`

### FR-3 User & Resident Management *(Admin)*
- **FR-3.1** Full CRUD on user accounts; passwords are BCrypt-hashed on save. — `/api/users`
- **FR-3.2** Assign role (ADMIN/STAFF/RESIDENT) and status (ACTIVE/INACTIVE). Inactive users cannot log in.
- **FR-3.3** View a searchable resident directory with denormalized unit/building/complex context. — `/api/residents`

### FR-4 Meter Management *(Admin / Staff)*
- **FR-4.1** Register meters of three types: **UNIT**, **BUILDING_COMMON**, **COMPLEX_COMMON**. Meter ID is the physical serial number. — `/api/meters`
- **FR-4.2** Each meter tracks its last reading value/date for quick reference.
- **FR-4.3** Delete is Admin-restricted; create/update allowed for Staff.

### FR-5 Meter Reading Capture *(Staff; Residents read-only)*
- **FR-5.1** Staff record a reading (value, date, notes) against a meter; year/month are auto-derived. — `POST /api/meters/{meterId}/readings`
- **FR-5.2** Readings can be **flagged** as anomalies for review.
- **FR-5.3** View paginated reading history per meter and the latest reading. — `GET /api/meters/{meterId}/readings`, `/latest`
- **FR-5.4** Advanced search across readings by meter, date range, and flagged status. — `GET /api/meter-readings/search`
- **FR-5.5** Residents view their own consumption history with a usage chart (kWh between consecutive readings). — `GET /api/meter-readings/my-history`

### FR-6 Billing Configuration *(Admin / Staff)*
- **FR-6.1** Define **Bill Item Configs**: description, rate, rate unit (sq.ft./kWh/fixed), calculation basis, taxable flag, SAC code, display order, and a validity window (`validFrom` / `validUntil`). — `/api/billing-config`
- **FR-6.2** Configs may be scoped to a complex and/or building type, or be **global** (null complex = applies to all).
- **FR-6.3** Calculation bases supported: **FIXED_AMOUNT, AREA, USAGE, COMPLEX_WEIGHTED_CAPACITY, OTHER**.
- **FR-6.4** Only configs valid for the bill's date are applied (period-aware). — `findForComplexOrGlobalByDate`

### FR-7 Bill Generation *(Staff)*
- **FR-7.1** Generate (or regenerate) a bill for a single unit for a given month/year. — `POST /api/billing/generate`
- **FR-7.2** Bulk-generate bills for an entire complex in one operation, distributing common-area costs. — `POST /api/monthly-billing/generate-for-complex`
- **FR-7.3** The bill engine computes, in order:
  1. Billing period (start, end, previous period end, bill date, due date).
  2. Electricity usage from start/end meter readings × rate.
  3. Line items per applicable config (fixed, area × rate, usage × rate, weighted-capacity share).
  4. Taxes — GST split into **CGST + SGST** (each half of the GST rate) on taxable items only.
  5. Financial summary — previous dues (from ledger), credits/adjustments, balance carried forward, delayed-payment charges if overdue, current charges, and total **amount due**.
  6. "Amount in words" conversion (Rupees & Paise).
- **FR-7.4** Each generated bill gets a unique bill number and produces a ledger DEBIT entry, and triggers a resident notification.
- **FR-7.5** List eligible units for billing, filtered by complex/building/unit/period. — `GET /api/billing/eligible-units`
- **FR-7.6** Residents view their own bills; staff/admin view bills by unit. Bills are exportable to PDF (client-side). — `GET /api/billing/my-bills`, `/api/billing/unit/{unitId}`

### FR-8 Common-Area Cost Distribution *(System logic)*
- **FR-8.1** Compute each complex's total **weighted capacity** = Σ(building capacity × residents per building).
- **FR-8.2** Read common meters (building/complex) and compute common consumption between periods.
- **FR-8.3** Allocate each unit a share of common cost proportional to its weighted capacity. — `ComplexBillingService.calculateElectricityReimbursementRate()`

### FR-9 Payments *(Staff record; Resident initiate/view)*
- **FR-9.1** Record a payment against a bill (amount, date, mode, transaction ID, notes) with the recording staff captured. — `POST /api/payments/record`
- **FR-9.2** Recording a payment updates bill status: `GENERATED → PARTIALLY_PAID → PAID` based on cumulative paid vs. amount due, and creates a ledger CREDIT entry.
- **FR-9.3** View payments per bill, per user, or "my payments" for the resident. — `/api/payments/bill/{billId}`, `/user/{userId}`, `/my-payments`

### FR-10 Financial Ledger *(All authenticated)*
- **FR-10.1** Maintain a per-(resident, unit) ledger of DEBIT (bills), CREDIT (payments), and OPENING_BALANCE entries with a running balance. — `/api/ledger`
- **FR-10.2** Provide balance-as-of-date queries and prevent duplicate entries per bill/payment.

### FR-11 Notifications *(Admin/Staff send; all receive)*
- **FR-11.1** Send notifications targeting a USER, BUILDING, COMPLEX, ROLE, ALL_RESIDENTS, ALL_STAFF, or GLOBAL audience. — `POST /api/notifications`
- **FR-11.2** Deliver notifications in real time via **SSE**; track per-user read status. — `GET /api/notifications/stream`
- **FR-11.3** List notifications (paginated), show unread count, mark one/all read. — `/api/notifications`, `/{id}/read`, `/read-all`, `/unread-count`
- **FR-11.4** A daily scheduler sends bill due-date reminders (configurable days before due date).

### FR-12 Support Tickets *(Resident raise; Staff/Admin manage)*
- **FR-12.1** Residents create tickets (category, description, priority) and view their own. — `POST /api/support-tickets`, `/my-tickets`
- **FR-12.2** Staff/Admin view all tickets, update status, and comment; Admin can assign tickets to staff. — `/api/support-tickets`, `/{id}/status`, `/{id}/assign`, `/{id}/comments`
- **FR-12.3** Categories: PLUMBING, ELECTRICAL, GENERAL_MAINTENANCE, BILLING_QUERY, OTHER. Statuses: OPEN, IN_PROGRESS, RESOLVED, CLOSED. Priorities: LOW, MEDIUM, HIGH, URGENT.

### FR-13 Dashboards *(Role-specific)*
- **FR-13.1** Admin dashboard — counts of users, units, buildings, complexes, flagged readings. — `GET /api/admin/dashboard/stats`
- **FR-13.2** Staff dashboard — readings due, readings entered today, flagged readings. — `GET /api/staff/dashboard/stats`
- **FR-13.3** Resident dashboard — current reading, last-month usage, current bill amount/status/due date. — `GET /api/user/dashboard`

### FR-14 Global Settings *(Admin)*
- **FR-14.1** Maintain system-wide billing parameters: GST rate, late-fee %, electricity rate, default due-days offset, reminder-days-before-due, payment-gateway toggle. — `/api/settings/global`

### FR-15 External API & Integrations *(Admin)*
- **FR-15.1** Create, list, and revoke scoped **API keys** (prefix + BCrypt-hashed secret, optional expiry). — `/api/admin/api-keys`
- **FR-15.2** Expose external data/health endpoints authenticated by API key. — `/api/external/data`, `/health`
- **FR-15.3** Configure, test, and trigger a **Salesforce** integration (OAuth client credentials, instance URL, enable flag). — `/api/integrations/salesforce/**`

---

## 6. Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| **NFR-1** | **Security** | Stateless JWT auth; BCrypt password hashing; role-based + method-level authorization; CORS whitelist; secrets externalized to environment variables; JPA prepared statements prevent SQL injection. |
| **NFR-2** | **Performance** | Strategic DB indexes on FKs and common filters (meter+date, bill+period, bill+status+due date, payment+bill/user). React Query client caching (5 min stale time). Dedicated thread pool for SSE to avoid blocking web threads. |
| **NFR-3** | **Scalability** | Stateless backend enables horizontal scaling. Multi-tenant data model (Company→Complex→Building→Unit) supports many properties on one deployment. |
| **NFR-4** | **Reliability** | Centralized exception handling (`@RestControllerAdvice`) returns consistent error envelopes; SSE heartbeats (every 25 s) keep streams alive; ledger guards against duplicate entries. |
| **NFR-5** | **Usability** | Responsive UI (desktop/tablet/mobile); role-specific navigation; client-side validation (React Hook Form + Zod); PDF bill export; real-time toasts. |
| **NFR-6** | **Maintainability** | Layered architecture (Controller→Service→Repository); DTO mapping via MapStruct; Lombok reduces boilerplate; clear package-by-feature structure. |
| **NFR-7** | **Auditability** | Creation timestamps on financial/comm entities; ledger running balance; reading "entered by" user; payment "received by" staff. |
| **NFR-8** | **Configurability** | Billing rates, taxes, due-date offsets, reminder windows all data-driven via `GlobalSettings` and `BillItemConfig` (no code changes to re-rate). |
| **NFR-9** | **Portability** | Backend config fully env-var driven (DB URL/credentials, JWT secret/expiry, port). |

---

## 7. System Architecture

### 7.1 High-level architecture

```
┌──────────────────────────────────────────────────────────────┐
│  FRONTEND — Next.js 15 (App Router), React 18, TypeScript     │
│  Portals: /admin · /staff · /user   (role-based shells)       │
│  UI: Radix/shadcn + Tailwind · Forms: RHF + Zod               │
│  Data: TanStack React Query + Axios · Charts: Recharts        │
│  PDF: html2pdf · Realtime: EventSource (SSE)                  │
└───────────────┬──────────────────────────────────────────────┘
                │  HTTPS / REST (JSON)  +  SSE stream
                │  Authorization: Bearer <JWT>  /  X-API-Key
                ▼
┌──────────────────────────────────────────────────────────────┐
│  BACKEND — Spring Boot 3.2.5 on Java 21                        │
│                                                                │
│  Web layer      → 25+ @RestControllers                        │
│  Security       → JWT filter + API-key filter, RBAC,          │
│                   BCrypt, CORS, @PreAuthorize                  │
│  Service layer  → Billing, MonthlyBilling, ComplexBilling,    │
│                   Payment, Ledger, Meter, Notification(+SSE),  │
│                   Salesforce integration (strategy pattern)    │
│  Schedulers     → BillReminder (daily 9AM) · SSE heartbeat     │
│  Mapping        → MapStruct DTO mappers                        │
│  Repository     → Spring Data JPA (+ Specifications)           │
│  Cross-cutting  → GlobalExceptionHandler, request logging      │
└───────────────┬──────────────────────────────────────────────┘
                │  JDBC / Hibernate (SQLServerDialect)
                ▼
┌──────────────────────────────────────────────────────────────┐
│  DATABASE — Microsoft SQL Server (MeterMaestroDB)             │
│  ~20 tables · UUID PKs (Meter uses serial) · indexed FKs      │
└──────────────────────────────────────────────────────────────┘

  External system ──(X-API-Key)──► /api/external/**
  Backend ──(strategy/mock)──► Salesforce CRM
```

### 7.2 Backend layering (request flow)

`HTTP request → CORS filter → JWT/API-key filter → DispatcherServlet → @RestController → @Service (business logic, @Transactional) → Spring Data Repository → Hibernate → SQL Server`, with `@PreAuthorize` checks at the method boundary and `GlobalExceptionHandler` translating exceptions to HTTP status codes.

### 7.3 Technology stack

**Backend**
| Concern | Technology | Version |
|---------|-----------|---------|
| Language / Runtime | Java | **21** |
| Framework | Spring Boot | 3.2.5 |
| Security | Spring Security 6 + JJWT | 0.11.5 |
| Persistence | Spring Data JPA / Hibernate | (BOM) |
| Database | Microsoft SQL Server (mssql-jdbc) | (BOM) |
| Mapping | MapStruct | 1.5.5.Final |
| Boilerplate | Lombok | 1.18.30 |
| Build | Maven (compiler 3.11.0, surefire 3.0.0-M5) | — |
| Monitoring | Spring Boot Actuator | (BOM) |
| Test | JUnit 5 + Mockito | (BOM) |

**Frontend**
| Concern | Technology | Version |
|---------|-----------|---------|
| Framework | Next.js (App Router) | 15.2.3 |
| UI runtime | React / TypeScript | 18.3.1 / 5 |
| Components | Radix UI / shadcn | 1.x–2.x |
| Styling | Tailwind CSS | 3.4.1 |
| Server state | TanStack React Query | 5.66.0 |
| HTTP | Axios | 1.7.2 |
| Forms / validation | React Hook Form + Zod | 7.54.2 / 3.24.2 |
| Charts | Recharts | 2.15.1 |
| PDF export | html2pdf.js | 0.10.1 |
| Dates | date-fns / react-day-picker | 3.6.0 / 8.10.1 |
| (Present, not yet wired) | Firebase / Genkit (Gemini) | 11.3.0 / 1.0.4 |

---

## 8. Data Model

### 8.1 Entity hierarchy

```
RealEstateCompany
  └─< HousingComplex
        ├─< Building
        │     └─< Unit
        │           ├─< UnitResident >── User        (M:N w/ relationship type)
        │           ├─< Meter (UNIT) ─< MeterReading >── User (entered by)
        │           ├─< Bill ─< BillDetailsLineItem
        │           │         └─< Payment >── User (payer) + User (received by)
        │           └─< LedgerEntry  (per user+unit, running balance)
        ├─< Meter (BUILDING_COMMON / COMPLEX_COMMON) ─< MeterReading
        └─< BillItemConfig   (or global when complex = null)

User ──< SupportTicket ─< SupportTicketComment
User ──< Notification (sender) ; Notification ─< UserNotificationStatus >── User
User ──< ApiKey
Singletons: GlobalSettings · SalesforceConfig
```

### 8.2 Core entities (selected fields)

| Entity | Represents | Key fields |
|--------|-----------|-----------|
| **RealEstateCompany** | Property management firm | name, regnNo, pan, gstin, sac, logoUrl |
| **HousingComplex** | Residential society | name, address, state, stateCode |
| **Building** | Block/tower | name, type, meterCapacityWatts |
| **Unit** | Apartment/flat/villa | number, areaSqFt |
| **User** | Admin/Staff/Resident (implements `UserDetails`) | name, email (unique), password, role, status |
| **UnitResident** | Unit↔User link | relationshipType; unique (unitId,userId) |
| **Meter** | Physical meter | id (serial), type, location, lastReading(+date) |
| **MeterReading** | One reading | readingValue, readingDate, year, month, flagged, enteredBy |
| **BillItemConfig** | Charge template | description, rate, rateUnit, calculationBasis, isTaxable, validFrom/Until, sacCode |
| **Bill** | Periodic invoice | billNumber (unique), period, dues/credits/charges, GST split, usageKwh, amountDue, status |
| **BillDetailsLineItem** | Invoice line | description, rate, quantity, taxable/non-taxable amounts, total |
| **Payment** | Payment vs. a bill | amountPaid, paymentDate, mode, transactionId, payer, receivedBy |
| **LedgerEntry** | Account movement | entryType (DEBIT/CREDIT/OPENING_BALANCE), debit/credit, balanceAfterTransaction |
| **Notification** / **UserNotificationStatus** | Message + read tracking | title, message, targetType/Id/Role; isRead, readAt |
| **SupportTicket** / **Comment** | Service request | category, status, priority; text |
| **GlobalSettings** | System config | gstRate, lateFeePercentage, electricityRate, reminderDays, dueDaysOffset |
| **ApiKey** | External access token | keyPrefix, hashedKey, scopes, expiresAt, isActive |
| **SalesforceConfig** | CRM integration config | clientId, clientSecret, instanceUrl, isEnabled, lastValidatedAt |

### 8.3 Key enums

- **User.Role:** ADMIN, STAFF, RESIDENT
- **User.Status:** ACTIVE, INACTIVE
- **Meter.MeterType:** UNIT, BUILDING_COMMON, COMPLEX_COMMON
- **BillItemConfig.CalculationBasis:** AREA, FIXED_AMOUNT, USAGE, COMPLEX_WEIGHTED_CAPACITY, OTHER
- **Bill.BillStatus:** DRAFT, GENERATED, SENT, PAID, PARTIALLY_PAID, OVERDUE, CANCELLED
- **UnitResident.RelationshipType:** OWNER, TENANT, FAMILY_MEMBER, RESIDENT
- **LedgerEntry.LedgerEntryType:** DEBIT, CREDIT, OPENING_BALANCE
- **SupportTicket:** Category {PLUMBING, ELECTRICAL, GENERAL_MAINTENANCE, BILLING_QUERY, OTHER}, Status {OPEN, IN_PROGRESS, RESOLVED, CLOSED}, Priority {LOW, MEDIUM, HIGH, URGENT}
- **Notification.TargetType:** USER, BUILDING, COMPLEX, ROLE, ALL_RESIDENTS, ALL_STAFF, GLOBAL

### 8.4 Data integrity notes
- Most PKs are UUID strings; **Meter** uses its physical serial as the ID.
- Money stored as `DECIMAL(15,2)`; rates as `DECIMAL(19,4)`.
- Cascade delete down the property hierarchy; meter→owner FKs SET NULL to preserve reading history.
- Unique constraints: `User.email`, `Bill.billNumber`, `(unitId,userId)`, `(notification_id,user_id)`.

---

## 9. Security Design

- **Authentication:** Stateless JWT (HS256), email as principal, 24 h default expiry. API-key alternative for machine clients (`X-API-Key`, BCrypt-hashed at rest, scoped, optional expiry).
- **Authorization:** Two-tier — URL rules in `SecurityConfig` + method-level `@PreAuthorize`. Three roles map to portal boundaries (`/admin`, `/staff`, `/user`).
- **Public endpoints:** `POST /api/auth/login`, CORS `OPTIONS /**`, `/actuator/health`, `/actuator/info`. Everything else requires authentication; sensitive admin areas require ADMIN.
- **Transport/secrets:** CORS whitelist (dev origins 9002/6000/3000 + Cloud Workstations); all secrets via env vars (`DB_*`, `JWT_SECRET`, `JWT_EXPIRATION`, `PORT`).
- **Password storage:** BCrypt (strength 10).
- **Production hardening (open items):** rotate `JWT_SECRET`, enforce HTTPS, restrict CORS to real origins, review actuator exposure.

---

## 10. Key Workflows

**10.1 Monthly billing (bulk)**
1. Staff selects complex + month/year (`/staff/monthly-bill-generation`).
2. Backend computes complex weighted capacity and common-meter consumption.
3. For each unit: applies valid bill-item configs (fixed/area/usage), allocates common-cost share, computes GST (CGST+SGST), folds in previous dues/credits and any delayed-payment charge.
4. Persists bill + line items, writes a ledger DEBIT, assigns a unique bill number, and notifies residents.
5. Returns counts (generated/updated) and total billed.

**10.2 Payment & ledger**
1. Resident pays / staff records payment (`/api/payments/record`).
2. System sums payments vs. amount due → updates status (PARTIALLY_PAID/PAID).
3. Writes a ledger CREDIT entry with new running balance.

**10.3 Real-time notification**
1. Client opens `EventSource` to `/api/notifications/stream?token=<JWT>`.
2. Filter authenticates via the query-param token; controller registers an `SseEmitter` (30-min timeout) and sends a `connection` event.
3. Events (`new_notification`, `heartbeat`) push to the client; heartbeat scheduler keeps the connection alive.

**10.4 Bill reminder (scheduled)**
- Daily at 09:00, the scheduler finds bills due in *N* days (N from `GlobalSettings`) in non-terminal statuses and notifies active residents.

---

## 11. Deployment & Configuration

| Component | Run command | Default endpoint |
|-----------|-------------|------------------|
| Backend | `mvn spring-boot:run` (in `backend/`) | http://localhost:8080 |
| Frontend | `npm run dev` | http://localhost:9002 |
| Database | SQL Server instance | localhost:1433 / `MeterMaestroDB` |

**Backend environment variables:** `DB_URL`, `DB_USER`, `DB_PASS`, `JWT_SECRET`, `JWT_EXPIRATION`, `PORT`.
**Frontend environment variable:** `NEXT_PUBLIC_API_BASE_URL` (e.g. `http://localhost:8080/api`) — consumed by both the Axios client and the SSE stream URL.
**Schema/seed:** `backend/src/main/resources/schema.sql` (+ `schema-mssql.sql`) and `data.sql` (sample company/complex/buildings/units/users/meters/configs). `spring.jpa.hibernate.ddl-auto=update` lets Hibernate maintain the schema in dev.

---

## 12. Traceability — Blueprint vs. Implementation

| Original requirement | Status | Where |
|----------------------|--------|-------|
| Admin role to configure settings | ✅ Implemented | `/admin/**`, GlobalSettings, BillItemConfig |
| Staff role to enter readings via forms (with validation) | ✅ Implemented | `/staff/enter-reading`, reading flagging |
| Resident portal — view/print readings & bills | ✅ Implemented | `/user/**`, PDF export |
| Pay bills online | ⚠️ Partial | Payment **recording** done; live gateway settlement is a placeholder |
| Generate each month's bill | ✅ Implemented (+ bulk) | BillingService, MonthlyBillingService |
| Store data in SQL Server | ✅ Implemented | Hibernate SQLServerDialect |
| React frontend, Spring Boot backend | ✅ Implemented | Next.js/React + Spring Boot 3.2.5 / Java 21 |
| **Beyond blueprint** | ➕ Added | Ledger, GST taxation, common-cost distribution, SSE notifications, support tickets, API keys, Salesforce integration, multi-tenant hierarchy |

---

## 13. Known Gaps & Future Enhancements
- Wire a real payment gateway behind the resident "Pay" flow (the `paymentGatewayEnabled` flag and `services/payment.ts` mock are placeholders).
- Implement self-registration and password reset (UI links exist).
- Complete the Salesforce sync (currently strategy/mock) and surface sync status/history.
- Leverage the present Genkit/Gemini dependencies (e.g., anomaly explanation for flagged readings, natural-language bill queries).
- Fix the stale `BillingServiceTest` referencing the commented-out `GlobalBillingSettings` so `mvn test` passes cleanly.
- Production hardening per §9 (HTTPS, secret rotation, CORS tightening).

---

*Generated from source exploration of the MeterMaestro codebase (backend: Spring Boot/Java 21; frontend: Next.js 15). File paths and behavior reflect the repository at the documented date.*
