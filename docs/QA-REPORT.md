# MeterMaestro 2.0 — QA report

| | |
|---|---|
| Build under test | Backend `metermestro-backend-1.0.0.jar` (Spring Boot 4.2.0) · Frontend `metermaestro-web@1.0.0` (Next.js 16.4.6, production build) |
| Date | 28 November 2026 (finance and accounting module added) |
| Environment | Windows 11, Java 21.0.8, Node 22.12, SQL Server 2022 (Docker), Chromium (Playwright 1.65.1), 1440×900 and 390×844 viewports |
| Data | Fresh database seeded by `npm run seed:demo` before every full run |
| Verdict | **Pass.** All automated gates are green. Ten pre-existing business-logic defects are documented below and were deliberately not changed (scope: "do not change business logic"). |

## 1. Results

| Suite | Tool | Tests | Pass | Fail | Flaky |
|---|---|---|---|---|---|
| Backend unit + integration | JUnit 5, Spring Boot Test, H2 | 49 | 49 | 0 | 0 |
| Frontend unit | vitest + Testing Library | 86 | 86 | 0 | 0 |
| End-to-end, real stack | Playwright | 80 | 80 | 0 | 0 |
| Accessibility (within E2E) | axe-core, WCAG 2.1 A/AA + keyboard | 27 screen/dialog scans + keyboard check | 0 serious/critical | — | — |
| Static checks | `tsc --noEmit`, ESLint 9 | — | clean | — | — |
| Production build | `next build` | — | succeeds | — | — |

Evidence:

* `qa/playwright-report/index.html`: HTML report (steps, screenshots and traces of any failure).
* `qa/e2e-results.json`, `qa/e2e-results.xml`: machine-readable E2E results (JUnit XML for CI).
* `qa/unit-results.xml`: frontend unit results.
* `backend/target/surefire-reports/`: backend results.
* `demo/`: recorded walkthrough and 72 screenshots.

Re-run everything:

```bash
cd backend && mvn test && cd ..
npm run verify                      # typecheck, lint, unit tests, production build
# reset + seed the database (RUN.md), start backend (demo profile) and frontend, then:
npm run test:e2e
```

## 2. Test approach

* **Risk-based coverage.** Every v1 feature has at least one end-to-end case on the real stack
  (browser → Next.js → Spring Boot → SQL Server). Extra cases cover each v1 defect that was fixed,
  so a regression shows up as a named failure.
* **Business rules as oracles.** Expected values come from the backend's own calculations: bill
  totals, amounts in words, GST, ledger balances, flagged readings. The frontend never recomputes them.
* **Negative paths.** Each form gets validation tests; permission tests cover cross-portal access,
  staff-vs-admin actions and cross-tenant isolation; error tests cover vacant-unit billing and
  gateway-disabled payment.
* **Non-functional checks.** axe-core on representative screens in both portals, keyboard navigation,
  a mobile layout check, and horizontal scrolling for wide tables.
* **Isolation.** Each spec signs in fresh, and test data uses unique suffixes so re-runs don't collide.
  Serial groups exist only where steps depend on each other (create → edit → delete).

## 3. End-to-end test matrix

All 80 cases passed on a freshly seeded database (run of 28 Nov 2026, 3.3 min, 0 retries used, 0 flaky).

### Authentication and access (`01-auth.spec.ts`)

| ID | Scenario | Result |
|---|---|---|
| AUTH-01 | Wrong password shows a clear message | Pass |
| AUTH-02 | Form validates before calling the server | Pass |
| AUTH-03 ×3 | Admin, staff and resident each land on their own portal | Pass |
| AUTH-04 | Signed-out users are sent to sign-in | Pass |
| AUTH-05 | A resident cannot open the admin portal | Pass |
| AUTH-06 | Sign out clears the session | Pass |
| AUTH-07 | Session stores the full identity (v1 stored only the token) | Pass |
| AUTH-08 | Demo-account shortcuts fill the form | Pass |

### Admin portal (`02-admin.spec.ts`)

| ID | Scenario | Result |
|---|---|---|
| ADM-01 | Overview totals; grouped navigation; Societies hidden from society admins | Pass |
| ADM-02 | Companies: create, edit, delete | Pass |
| ADM-03 | Complexes: list and validation | Pass |
| ADM-04 | Buildings: create with type and capacity, delete | Pass |
| ADM-05 | User accounts: create resident (password rule), filter by role, edit | Pass |
| ADM-06 | Units: create (area validation), assign and remove a resident; dialog updates live | Pass |
| ADM-07 | Meters: type/unit/date columns populated (F-05); create, edit, delete | Pass |
| ADM-08 | Unit clean-up after meter removal | Pass |
| ADM-09 | Residents directory search and detail page | Pass |
| ADM-10 | Readings open filtered from `?flagged=true` (F-17) | Pass |
| ADM-11 | Bill items: taxable flag round-trips (F-07); valid-until validation | Pass |
| ADM-12 | Transactions: server search, mode and resident filters (F-10) | Pass |
| ADM-13 | Notifications: compose to all residents | Pass |
| ADM-14 | Billing settings save all six fields (F-06) | Pass |
| ADM-15 | Integrations: real API key create, reveal once, revoke (F-08); Swagger link | Pass |
| ADM-16 | Integrations: Salesforce form uses backend field names (F-09) | Pass |
| ADM-17 | Support desk: admins assign tickets | Pass |
| ADM-18 | Society modules: disabling hides the module for residents; re-enabling restores it | Pass |
| ADM-19 | Tenant isolation: society B's admin sees nothing of society A | Pass |

### Staff portal (`03-staff.spec.ts`)

| ID | Scenario | Result |
|---|---|---|
| STF-01 | Overview; link opens flagged readings | Pass |
| STF-02 | Enter a normal reading; form resets | Pass |
| STF-03 | Lower reading asks for confirmation and is flagged | Pass |
| STF-04 | Reading validation (two decimals) | Pass |
| STF-05 | Readings list filters by meter and flagged | Pass |
| STF-06 | Single unit: status, bill document (GSTIN, amount in words, no hard-coded logo), PDF download | Pass |
| STF-07 | Batch generation for a building and period; no partial failures | Pass |
| STF-08 | Vacant unit explains why it cannot be billed (D-01) | Pass |
| STF-09 | Monthly run: owner-less units excluded, total validation, result summary (F-11) | Pass |
| STF-10 | Approve a pending booking; names instead of IDs (F-15) | Pass |
| STF-11 | Add an amenity | Pass |
| STF-12 | Broadcast to the society; channel validation | Pass |
| STF-13 | Support: reply and change status; Assign hidden from staff (F-16) | Pass |
| STF-14 | Notify a specific resident (F-20) | Pass |

### Resident portal (`04-resident.spec.ts`)

| ID | Scenario | Result |
|---|---|---|
| RES-01 | Overview: unit, current bill, usage chart, recent bills (F-04) | Pass |
| RES-02 | Open a bill and download the PDF (F-13) | Pass |
| RES-03 | Pay: outstanding bill offered; gateway-disabled message; recent payments | Pass |
| RES-04 | Statement: debits, credits, running balance (F-01) | Pass |
| RES-05 | Usage history from the unit meter (D-03 workaround) | Pass |
| RES-06 | Amenities: time validation, instant booking, cancellation | Pass |
| RES-07 | Community: post and comment; no raw IDs (F-15, D-05) | Pass |
| RES-08 | Help: raise a request (validation) and reply | Pass |
| RES-09 | Notifications: bell preview and mark all read (F-02) | Pass |

### UX enhancements from the market review (`06-enhancements.spec.ts`)

See [MARKET-RESEARCH.md](MARKET-RESEARCH.md) for why each feature exists.

| ID | Scenario | Result |
|---|---|---|
| ENH-01 | Command palette: Ctrl+K opens focused; jump to a page; find a resident by name; empty state; Escape closes | Pass |
| ENH-02 | Collections: rate bar, part-paid and not-billed statuses, unpaid listed first, Unpaid filter, search, CSV export file name | Pass |
| ENH-03 | Record an office payment: outstanding pre-filled, cheque reference label, amount validation, success toast, unit turns Paid | Pass |
| ENH-04 | Payment reminder to the unit owner; the owner sees it in their inbox | Pass |
| ENH-05 | Admin receipt for a recorded payment (cheque number, mode), PDF download name | Pass |
| ENH-06 | Resident payment history opens a receipt | Pass |
| ENH-07 | Reading round: two-decimal rule, Enter saves, usage preview, lower reading needs "Save as flagged", flagged count | Pass |
| ENH-08 | Notification channels: in-app locked on, SMS off/on persists across reload | Pass |
| ENH-09 | Phones: resident tab bar (active tab, navigation, More opens the menu); admins keep the drawer | Pass |
| A11Y-05 | axe on Collections, the record-payment dialog, the command palette, the reading round and notification channels | Pass (0 serious/critical) |

### Finance and accounting (`07-finance.spec.ts`)

See [FINANCE.md](FINANCE.md) for the module design.

| ID | Scenario | Result |
|---|---|---|
| FIN-01 | Viewer, billing user and admin see only their permitted menus; admins move between administration and finance; residents are sent back to their portal | Pass |
| FIN-02 | Dashboard KPI cards compared with the previous period; day, month and financial-year views; trend chart | Pass |
| FIN-03 | Billing user raises an invoice: validation, live GST and totals, Enter adds a line, issue posts it, supplier GSTIN printed, over-receipt refused, full receipt marks it Paid, PDF | Pass |
| FIN-04 | Accountant records a vendor bill (vendor required), it appears in payables, then pays it | Pass |
| FIN-05 | Journal cannot be posted until debits equal credits; cancelling needs a reason and hides it from the day book unless asked | Pass |
| FIN-06 | Viewer opens profit and loss, a balanced balance sheet, trial balance, cash flow, daily summary (CSV) and a ledger | Pass |
| FIN-07 | Add a ledger to the chart of accounts and delete it | Pass |
| FIN-08 | Admin changes the invoice number format (live preview) and turns on approval; billing user can only save drafts; admin approves and it is numbered in the new format | Pass |
| FIN-09 | Admin hides a KPI card; grants and resets a role permission, which the viewer sees immediately | Pass |
| FIN-10 | Turning the society's finance module off withdraws all finance access | Pass |
| A11Y-06 | axe on eight finance screens | Pass (0 serious/critical) |

### Platform, accessibility, responsive (`05-platform-a11y.spec.ts`)

| ID | Scenario | Result |
|---|---|---|
| PLT-01 | Super admin onboards a society; its admin signs in and sees only their own data | Pass |
| A11Y-01 | Sign-in page: axe WCAG 2.1 AA | Pass (0 serious/critical) |
| A11Y-02 | Admin tables, forms and dialogs | Pass (0 serious/critical) |
| A11Y-03 | Staff and resident screens | Pass (0 serious/critical) |
| A11Y-04 | Keyboard: skip link and visible focus | Pass |
| RSP-01 | Mobile navigation drawer (390 px) | Pass |
| RSP-02 | Wide tables scroll horizontally without breaking the layout | Pass |

## 4. Unit and integration tests

**Frontend (86)**: finance (invoice totals and GST split matching the server, voucher balancing, financial-year presets, finance portal access and menu gating); collections maths (status buckets, outstanding, rate, follow-up order, reminder text), reading-round checks (two-decimal rule, lower readings, read-this-month, route order), command-palette matching, mobile tab gating, CSV quoting and formula neutralisation, receipt numbers; error-message mapping (Spring `ErrorResponse`, field errors, plain text, network,
403), Spring `Page` normalisation (both shapes), parameter cleaning, bill-to-pay selection rules,
payable statuses, "Due" labelling, usage calculation (no negative usage for flagged readings),
chart series, billing period defaults across year boundaries, INR formatting, Java `LocalDate`
parsing without time-zone shift, navigation gating by module and account role, per-portal inbox
links, session storage compatibility with v1 keys, JWT decoding, role routing, StatusBadge, DataTable
states and search.

**Backend (49)**:

| Class | Tests | Covers |
|---|---|---|
| `FinanceAccountingIntegrationTest` | 10 | Finance roles and default permissions, default chart, invoice issue and GST, receipts limited to the balance, vendor bills and payments, balanced journals, P&L / balance sheet / trial balance / cash flow / ledger / ageing / dashboard figures that tie out, cancellation rules, tenant isolation, configurable permissions and invoice format, approval workflow, idempotent maintenance sync |
| `BillingPaymentFlowIntegrationTest` | 4 | Admin builds the hierarchy and generates a bill; staff payment is searchable and tenant-scoped; resident sees unit and ledger; create ignores client-supplied ids (Hibernate 7) |
| `CrossTenantIsolationIntegrationTest` | 1 | Society A cannot read society B over HTTP |
| `RequestLoggingFilterTest` | 3 | SSE responses are not buffered (regression for the live-notification defect) |
| `JwtUtilTest` | 5 | Subject/tenant/role round trip, HS256 header unchanged from v1, super-admin token without tenant, wrong key rejected, expired token rejected (jjwt 0.13) |
| `MeterServiceTest` | 8 | Reading rules, flagging lower readings, unknown meter |
| `BookingServiceTest` | 3 | Amenity booking rules |
| `SlabTariffServiceTest` | 3 | Slab electricity tariff |
| `ChannelPreferenceServiceTest` | 3 | Notification channel preferences |
| `RazorpaySignatureTest` | 6 | Payment and webhook signature verification |
| `TenantEntityListenerTest` | 3 | Society stamping on writes |

## 5. Defects

### 5.1 Found and fixed during the migration

| ID | Severity | Area | Defect | Fix | Regression test |
|---|---|---|---|---|---|
| M-01 | Critical | Backend / SSE | The request-logging filter buffered `/api/notifications/stream`, so each connection closed after one event. That caused a reconnect storm, leaked emitters and stalled requests. | Filter skips event streams | `RequestLoggingFilterTest`, ADM-06, RES-09 |
| M-02 | High | Backend / Hibernate 7 | Creating a company or building with `"id": ""` returned 500 | Server clears the id on create | `createIgnoresClientSuppliedIds`, ADM-02, ADM-04 |
| M-03 | High | Backend | Transactions endpoint used by the UI did not exist | `GET /api/payments` with filters | ADM-12 |
| M-04 | Medium | Frontend / a11y | Notification items had an `aria-label` with only the title while showing the message too (WCAG 2.5.3 label-in-name). Found by the new A11Y-05 scan | Name now comes from the visible text; unread state announced via screen-reader text | A11Y-05 |
| M-05 | Medium | Finance (new code) | With approval on, "save and issue" by a billing user reported a missing custom field before the missing permission | Permission checked before validation | `adminsConfigurePermissionsAndInvoiceFormat` |
| F-01…F-21 | Low to critical | Frontend | v1 UI defects (crashes, mock data, wrong fields, dead links, raw IDs, 403 actions) | Rebuilt screens | See [MIGRATION.md §4.5](MIGRATION.md#45-v1-frontend-defects-fixed) and the IDs in §3 |

### 5.2 Pre-existing defects in business logic

These are **not fixed**, because the brief was to keep business logic unchanged. Each one needs a product
decision. Where it matters, the UI explains the behaviour, or the tests and demo data avoid triggering it.

| ID | Severity | Where | Behaviour | Impact | How 2.0 handles it | Recommended fix |
|---|---|---|---|---|---|---|
| **D-06** | **High** | `BillingService.generateBillNumber` | The bill number is `ARG/<FY>/<unit>-<n>`, where *n* = bills in that month + 1. It has no month in it, so the same unit gets the same number in two months whenever *n* matches, and the unique key on `bill_number` rejects the second bill (`Violation of UNIQUE KEY … ARG/26-27/A-101-0001`). | Single, batch and monthly generation can fail for some units, depending on order. The failure is surfaced as "Bill generation failed for unit …" / "N bills generated, M failed". | The failure is shown per unit, and batch summaries count failures. Tests bill a period in an unbilled year. | Include the month in the number, or use a per-society sequence |
| D-02 | High | `MonthlyBillingService` | The monthly run is one transaction, so one unit's failure (e.g. D-06) rolls back every unit ("Transaction silently rolled back because it has been marked as rollback-only"). | The whole run fails with 500 | Excludes units it knows will fail (no owner) before submitting; shows the server error | One transaction per unit, and report failures |
| D-01 | Medium | `LedgerService` | Bills are posted to the unit **owner**; a unit with only a tenant, or vacant, cannot be billed (the bill is rolled back). | Tenant-only units can't be billed | Explains the rule in the error and in the monthly run's exclusion list; the seed makes every billed unit owner-occupied | Decide whom tenant-occupied units bill to |
| D-04 | Medium | `BillingService` (line 176) | Regenerating an existing bill sets its status back to `GENERATED`, even when it is PAID or PARTIALLY_PAID. | A paid bill can show as Due again | Single and batch generation offer *Generate* only for units without a bill; the monthly run states that existing bills are recalculated; tests and the demo avoid regenerating paid periods | Keep the payment status, or block regeneration of paid bills |
| D-03 | Medium | `GET /api/meter-readings/my-history` | Returns readings **entered by** the caller (staff), not readings of the caller's unit, so it is always empty for residents. | v1 usage page was always empty | Resident usage reads the unit meter's readings instead (`/meters/{id}/readings`) | Rename the endpoint, or filter by the resident's unit |
| D-05 | Low | Community DTOs | Posts and comments expose `authorUserId` only, not the author's name | Names can't be shown | Shows "You" or "Neighbour" instead of raw IDs | Add `authorName` to the DTO |
| D-07 | Low | `RealEstateCompany` | Companies are not tenant-scoped (no society filter) | The companies list is not filtered by society, so in a multi-society deployment admins can see other societies' companies | Unchanged (contract) | Add the tenant filter |
| D-08 | Low | `StaffDashboardService` | `readingsDue` is a fixed placeholder (15) | The figure is not real | Labelled "Estimate for this period" | Count meters without a reading this cycle |
| D-09 | Low | `AdminDashboardService` | "Recent readings" counts readings in the last 30 days, not meters read | Can overstate coverage | Labelled "Readings in the last 30 days" | Clarify the metric |
| D-10 | Low | `GlobalSettings.paymentGatewayEnabled` | The flag is stored but never read; the gateway is on whenever Razorpay keys are configured | The settings switch would mislead | Switch hidden in Settings; payment page reports the server's gateway status | Honour the flag, or remove it |
| D-11 | Info | SSE + Spring Security | When a browser disconnects from the stream, the async error dispatch logs "Unable to handle the Spring Security Exception because the response is already committed" | Log noise only | — | Permit the async/error dispatch for the stream, or lower that logger |

## 6. Test-stability notes

During stabilisation, three intermittent failures were investigated to the root cause rather than retried away:

1. **STF-07 batch generation**: failed whenever A-101 happened to be the first unit billed in a
   month. Root cause: D-06 (bill-number collision with the previous month). The old assertion
   `/\d+ bills generated/` also matched "4 bills generated, 1 failed", which hid the failure. The
   test now bills an unbilled period and asserts that no failure toast appears.
2. **STF-14 notify a specific resident**: the resident list was empty because staff get 403 on
   `/api/users`. This was a real v1 defect (F-20), not flakiness. Fixed in the UI.
3. **ADM-06 and other admin cases timing out under load**: caused by M-01 (SSE buffering). Fixed in the backend.

Playwright keeps `retries: 1` so that any future intermittent pass is **reported as flaky**, not hidden.
The final run used no retries.

## 7. Not covered by automation

| Area | Reason | Manual check |
|---|---|---|
| Live Razorpay checkout | Needs merchant keys | With test keys: pay a bill and confirm the webhook marks it Paid |
| Email, SMS, WhatsApp delivery | Needs provider credentials | Set `MAIL_*` / `TWILIO_*`, then send a broadcast |
| Web push delivery | Needs a user permission prompt | Click "Enable alerts", send a notification, see the OS notification |
| Browsers other than Chromium | Single-browser run | Smoke test in Firefox and Safari before release |
| Load and performance | Out of scope | Recommend a k6 run on bill generation and the transactions search |
