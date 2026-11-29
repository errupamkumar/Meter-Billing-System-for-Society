# Finance and accounting module

A Tally-style billing and accounting module for housing societies: invoices, expenses, double-entry
books, a configurable dashboard and financial statements. It lives in its own portal (`/finance`),
used by accountants, billing users and read-only viewers, and by society admins from their sidebar.

| | |
|---|---|
| Backend | `com.example.metermestrobackend.finance` (model, repository, service, web, dto) |
| Frontend | `src/features/finance/*`, routes under `src/app/finance/*` |
| API | `/api/finance/**` (OpenAPI at `/swagger-ui.html`) |
| Tests | `FinanceAccountingIntegrationTest` (10), `tests/unit/finance.test.ts` (13), `tests/e2e/07-finance.spec.ts` (11) |
| Demo accounts | `accountant@soca.com`, `billing@soca.com`, `viewer@soca.com` (password `password`) |

---

## 1. Analysis of the existing code flow

What the module had to fit into:

| Area | How it works today | Consequence for finance |
|---|---|---|
| **Tenancy** | Each request carries the society in the JWT. `TenantContext` holds it; a Hibernate `tenantFilter` scopes reads; `TenantEntityListener` stamps writes. `findById` bypasses the filter. | Every finance table is `TenantOwned`. Services also check ownership on every lookup by id (`FinanceContext.owned`), so another society's ids return 404. |
| **Roles** | `User.Role` = SUPER_ADMIN, SOCIETY_ADMIN, ADMIN, STAFF, RESIDENT. Login returns one *portal* role (admin / staff / resident). | Added ACCOUNTANT, BILLING_USER and VIEWER, which sign in to a new **finance** portal. What each may do is a per-society permission matrix, not a hard-coded rule. |
| **Modules** | `FeatureKey` + `SocietyFeature` switch modules per society; menus hide disabled modules. | Added `ACCOUNTING`. When it is off, every finance permission is withdrawn. Inside finance, invoicing, expenses, accounting and reports can be switched separately. |
| **Maintenance billing** | `BillingService` generates bills; `PaymentService` records payments; `LedgerService` keeps a per-resident statement (debit/credit with a running balance). There is no general ledger. | The general ledger is new. Maintenance bills and payments are **posted into it by a sync** that reads them. The billing code is untouched, so its rules and known defects (QA report D-01…D-11) are unchanged. |
| **Numbering** | Bill numbers come from a count of bills (pre-existing defect D-06: collisions). | Finance numbers use a locked per-society counter table (`fin_sequence`), so numbers are never reused. |
| **Errors** | `GlobalExceptionHandler` maps IllegalArgument → 400, IllegalState → 409, EntityNotFound → 404, AccessDenied → 403. | Finance services throw those, with messages written for the user. |

## 2. Design

```
 Invoice ─issue─▶ Sales voucher      Dr Sundry debtors   Cr Income, Cr Output GST
   └─receipt───▶ Receipt voucher     Dr Cash/Bank        Cr Sundry debtors
 Expense ─paid now─▶ Payment voucher Dr Expense, Dr Input GST   Cr Cash/Bank
   └─on credit──▶ Purchase voucher   Dr Expense, Dr Input GST   Cr Sundry creditors
        └─pay──▶ Payment voucher     Dr Sundry creditors          Cr Cash/Bank
 Journal / contra (manual)           any balanced lines
 Maintenance bill (sync) ─▶ Sales    Dr Maintenance receivable  Cr Maintenance charges, Cr Late fees, Cr Output GST
 Maintenance payment (sync) ─▶ Receipt  Dr Cash (mode Cash) or Bank   Cr Maintenance receivable
                     │
                     ▼
         fin_voucher + fin_voucher_line  ──▶ every report and the dashboard
```

**Rules enforced by `PostingService`, the only way into the books:**

- A voucher has at least two lines.
- Each line is a debit or a credit, never both, and never negative.
- Debits equal credits.
- All accounts belong to the society.

**Vouchers are never edited.** A mistake is *cancelled* (with a reason), stays visible in the day
book, and stops counting in every report.

**Documents keep their vouchers in step:**

- Cancelling an invoice cancels its sales voucher. An invoice that has receipts cannot be cancelled; post a credit note journal instead.
- Cancelling an expense cancels its voucher and its payment vouchers.
- Vouchers created by documents cannot be cancelled from the day book. They are cancelled from their document.

**Maintenance sync is idempotent.** It is keyed by bill or payment id. If a bill's amount or date
changed (because it was regenerated), its voucher is cancelled and re-posted. A bill that is
cancelled or back in draft has its voucher cancelled. The sync runs:

- from *Sync society billing* on the dashboard;
- automatically, at most once a minute, when a finance dashboard or report is opened (Finance settings → *Post society billing to the books*).

### Data model (new tables, created by `ddl-auto=update`)

| Table | Purpose |
|---|---|
| `fin_account` | Chart of accounts: code, name, Tally group, system key, opening balance (signed, Dr +), active |
| `fin_voucher`, `fin_voucher_line` | Double-entry vouchers (type, number, date, narration, source document, status) and their lines |
| `fin_party` | Customers and vendors (GSTIN, contact, optional link to a resident account) |
| `fin_invoice`, `fin_invoice_line` | Sales invoices with GST per line, status, custom-field values |
| `fin_expense` | Expenses and vendor bills |
| `fin_settlement` | Receipts against invoices and payments against expenses |
| `fin_settings` | Per-society configuration (format, workflow, modules, dashboard, custom fields) |
| `fin_role_permission` | Per-society overrides of role defaults |
| `fin_sequence` | Locked number counters per series (voucher type and financial year, invoices, expenses) |

No existing table changes. Removing the module means dropping the `fin_*` tables.

### Chart of accounts

Each society starts with a ready-made chart of 34 accounts in Tally's groups. Examples:

| Group | Accounts |
|---|---|
| Capital account | Society corpus fund |
| Reserves and surplus | Sinking and repairs funds |
| Duties and taxes | Output GST, TDS payable |
| Sundry debtors | Customers; maintenance receivable from members |
| Bank accounts, Cash in hand | Bank account, cash in hand |
| Direct income | Maintenance charges, hall hire, parking |
| Direct expenses | Common electricity, water, security, housekeeping, lift maintenance |
| Indirect expenses | Repairs, salaries, office and administration, insurance, bank charges, round off |

Accounts marked *System* are posted to automatically: they cannot be deleted, change group or be
made inactive. You can add accounts, rename them and set opening balances. An account with entries
cannot be deleted; make it inactive instead.

## 3. Roles and permissions

| Permission | Accountant | Billing user | Viewer | Staff |
|---|:-:|:-:|:-:|:-:|
| See the finance dashboard | ✓ | ✓ | ✓ | |
| Create and edit draft invoices | ✓ | ✓ | | |
| Issue and cancel invoices | ✓ | | | |
| Record receipts and vendor payments | ✓ | ✓ | | |
| Record expenses | ✓ | ✓ | | |
| Record expenses above the approval limit, cancel expenses | ✓ | | | |
| Manage customers and vendors | ✓ | ✓ | | |
| Post and cancel journal vouchers | ✓ | | | |
| Manage the chart of accounts and opening balances | ✓ | | | |
| View financial reports and ledgers | ✓ | | ✓ | |
| Configure maintenance charges, unit charges, bill format and rules | ✓ | | | |
| Generate maintenance bills | ✓ | ✓ | | |
| Change finance settings, dashboard and permissions | | | | |

The *maintenance billing* permissions are checked with `@perm.billing('…')`, so they keep working
when the accounting module is off:

- See the finance dashboard (collections, receipts, charge heads)
- Record receipts
- Configure maintenance charges
- Generate maintenance bills

Maintenance billing pages are under *Finance → Maintenance billing*: collections, generate bills,
monthly run, maintenance receipts, charge heads, unit charges, and bill format and rules. See
`FEATURES.md` and `.claude/skills/society-maintenance-billing/SKILL.md`.

- **Society admins** always have every permission, so they can't lock themselves out.
- **Residents** never have finance access.
- **Admins** change the matrix in *Finance settings → Roles and permissions* (per society, with *Reset to defaults*).
- **People get finance roles** in *Administration → User accounts* (Accountant, Billing user, Viewer).
- **Enforcement** happens on the server for every endpoint (`@PreAuthorize("@perm.has('…')")` and service checks). The UI hides what a user can't do.

## 4. Configuration (Finance settings)

| Tab | Settings |
|---|---|
| Workflow and defaults | Invoice approval required; expense approval limit; default payment terms; default GST rate; financial-year start month (April); automatic posting of society billing |
| Invoice format | Title, prefix, number format (`{PREFIX}`, `{FY}`, `{YYYY}`, `{MM}`, `{SEQ}`), sequence digits, yearly restart, layout (classic/compact), GST columns, bank details, terms, footer, with a live preview |
| Custom fields | Up to 10 extra invoice fields (e.g. event name, PO number), optionally required before issue; printed on the invoice |
| Dashboard | Which KPI cards show and in what order (revenue, expenses, net profit, receivables, invoices, payables, cash and bank, money received); which panels show |
| Modules | Invoicing, expenses, accounting, reports on or off. The whole portal is switched off in *Administration → Society → Modules → Finance and accounting* |
| Roles and permissions | The matrix in §3 |

**Approval workflow.** With *Invoices need approval* on, billing users can only save drafts, and
someone with *Issue and cancel invoices* approves and issues them. Expenses above the approval limit
need *Record expenses above the approval limit*.

## 5. Reports

All reports read posted vouchers only. Dates are inclusive. "Previous period" means the previous
month or months for whole-month ranges, otherwise the same number of days just before.

| Report | What it shows |
|---|---|
| **Dashboard** | KPIs for a day, a month or the financial year against the previous one, revenue vs expenses trend (14 days / 12 months / 5 years), where the money went, receivables by age, latest vouchers |
| **Profit and loss** | Direct income − direct expenses = gross surplus; plus indirect income − indirect expenses = net surplus or deficit; with a comparison column and change |
| **Balance sheet** | Capital, reserves, liabilities, and income less expenditure to date, against assets, as of any date; an optional column a year earlier; checked to balance. Unbalanced opening balances appear as *Difference in opening balances*, as in Tally |
| **Cash flow** | Direct method: cash and bank movements grouped as operating, investing (fixed assets, investments) or financing (capital, reserves, loans), from opening to closing cash. Cash ↔ bank transfers are excluded |
| **Trial balance** | Debit and credit balances of every account as of a date |
| **Ledger** | One account's opening balance, entries with the accounts they were against, running balance, closing balance |
| **Day book** | Every voucher in a period, filterable by type, with cancelled ones on request |
| **Daily, monthly, yearly** | Income, expenses, net, money in and out per day, month or financial year, with change |
| **Expense report** | By category (against the previous period) and by vendor, spending over time |
| **Invoice report** | Count, invoiced, received, still owed; by status and by customer |
| **Receivables, payables** | Unpaid invoices and vendor bills by age (not due, 1–30, 31–60, 61–90, 90+ days), plus member maintenance dues from the books |

Every report prints, and most export to CSV.

## 6. API

| Method | Path | Permission |
|---|---|---|
| GET | `/api/finance/me` | signed in |
| GET/PUT | `/api/finance/settings` | FINANCE_VIEW / SETTINGS_MANAGE |
| GET/PUT, POST | `/api/finance/permissions`, `/permissions/reset` | SETTINGS_MANAGE |
| POST | `/api/finance/sync` | JOURNAL_POST |
| GET, POST, PUT, DELETE | `/api/finance/accounts[/{id}]`, `/accounts/groups` | FINANCE_VIEW / ACCOUNTS_MANAGE |
| GET, POST, PUT | `/api/finance/parties[/{id}]` | FINANCE_VIEW / PARTY_MANAGE |
| GET, POST, PUT, DELETE | `/api/finance/invoices[/{id}]` | FINANCE_VIEW / INVOICE_CREATE |
| POST | `/api/finance/invoices/{id}/issue`, `/receipts`, `/cancel` | INVOICE_CREATE or INVOICE_APPROVE / PAYMENT_RECORD / INVOICE_APPROVE |
| GET, POST | `/api/finance/expenses[/{id}]`, `/{id}/payments`, `/{id}/cancel` | FINANCE_VIEW / EXPENSE_CREATE / PAYMENT_RECORD / EXPENSE_APPROVE |
| GET, POST | `/api/finance/vouchers[/{id}]`, `/{id}/cancel` | REPORTS_VIEW or JOURNAL_POST / JOURNAL_POST |
| GET | `/api/finance/dashboard?granularity=DAY|MONTH|YEAR&date=` | FINANCE_VIEW |
| GET | `/api/finance/reports/{trial-balance, profit-and-loss, balance-sheet, cash-flow, ledger, periodic, expenses, invoices}` | REPORTS_VIEW |
| GET | `/api/finance/reports/{receivables, payables}` | FINANCE_VIEW |

## 7. Extending

- **New report:** add a method to `ReportService` working from `VoucherLineRepository` totals, a record in `ReportDtos`, an endpoint in `FinanceReportsController`, and a page under `src/features/finance` with `PeriodBar` and `Gate permission="REPORTS_VIEW"`.
- **New document type** (e.g. credit note): build the entries, call `PostingService.post(type, date, narration, reference, Source.X, documentId, entries)`, and store the voucher id on the document.
- **New KPI card:** add the key to `FinanceSettingsService.KPI_KEYS`, compute it in `ReportService.dashboard`, and label it in `KPI_LABELS` (settings page).
- **New permission:** add it to `Permission` (with defaults); it appears in the matrix automatically.

## 8. Known limitations

- **No year-end closing entry.** The balance sheet carries *income less expenditure to date* as one line. A formal transfer to reserves can be posted as a journal.
- **TDS, e-invoicing (IRN) and GST returns** (GSTR-1/3B) are not generated. Output and input GST are tracked in their accounts, ready for a return.
- **Receipts against maintenance bills stay in society billing (Collections).** Finance sees them through the sync. Per-member ageing of maintenance dues lives in Collections.
- **Multi-currency and branches** are not supported (a single society book in rupees).
