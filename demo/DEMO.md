# MeterMaestro 2.0 — demo

| File | What it is |
|---|---|
| `MeterMaestro-walkthrough.webm` | A 6-minute recorded walkthrough of every role (admin, staff, resident, the finance team and the platform admin), with on-screen captions (1440×900). Opens in Chrome, Edge, Firefox or VLC. |
| `screenshots/01…72-*.png` | Screenshots of every screen: sign-in (1), admin (22, incl. collections, record payment, command palette, receipt), staff (12, incl. reading round and collections), resident (11, two in dark theme), phone (3, incl. tab bars), finance and accounting (22: dashboard, invoices, entry, expenses, parties, receivables, payables, vouchers, chart of accounts, ledger, the four statements, periodic, expense and invoice reports, an invoice, four settings tabs), platform (1) |

Both were produced from a freshly seeded database by `tests/e2e/demo.spec.ts`.

## Walkthrough script

| # | Role | Screen | What it shows |
|---|---|---|---|
| 1 | — | Sign in | One sign-in page for every role; demo-account shortcuts (local only) |
| 2 | Admin (Ritu Sharma) | Overview | Society totals, readings and flagged count, next steps; grouped navigation |
| 3 | | **Command palette** (new) | Ctrl+K, type "collec", Enter |
| 4 | | **Collections** (new) | Collection rate, collected, outstanding, unpaid first; *Unpaid* filter |
| 5 | | **Record payment** (new) | B-101 paid by cheque 778899; the unit turns Paid |
| 6 | | **Reminder** (new) | V-01 owner Rahul Mehta reminded |
| 7 | | **Receipt** (new) | Printable receipt for Kavita Das's cheque |
| 8 | | Units → Manage residents | Residents and relationships, edited in place |
| 9 | | Meters · Readings (flagged) · Bill items · Transactions | Populated columns; pre-filtered flagged readings; GST flag; server-side search |
| 10 | | Billing settings · Society modules · Integrations | All six settings saved; module switches; real API keys and Swagger link |
| 11 | | Notifications | Compose "Water supply interruption" to all residents, then send |
| 12 | | Support desk | Assign tickets to staff |
| 13 | Staff (Manoj Kumar) | Overview | "Start reading round" as the main action |
| 14 | | **Reading round** (new) | Route order, progress, usage preview, Enter to save, lower readings called out |
| 15 | | Enter reading | AG-EM-A-201: previous reading shown, 6342.5 kWh saved |
| 16 | | Generate bills | A-101 → bill document (GSTIN, line items, CGST/SGST, amount in words), PDF downloaded |
| 17 | | Monthly run | Complex totals; owner-less units excluded with the reason |
| 18 | | Bookings | Approve "Daughter's birthday" (resident shown by name and unit) |
| 19 | Resident (Anil Verma, A-101) | Overview · Bills | Current bill, latest reading, usage chart; the same bill document as staff see |
| 20 | | Statement · Usage · Pay · Amenities · Community · Help | Ledger, meter history, payment with receipts, bookings, channels, requests |
| 21 | | Notification bell · **Channels** (new) | The admin's notice arrived live; choose app, push, email, SMS, WhatsApp |
| 22 | | Theme | Dark theme and back |
| 23 | Accountant (Asha Rao) | **Finance dashboard** (new) | Revenue, expenses, net result, dues and cash against the previous period; day, month and year |
| 24 | | **Invoice entry** (new) | Customer, items, live GST and total; issued with the society GSTIN and posted to the books |
| 25 | | **Expenses · Vouchers** (new) | Paid now or vendor bills; balanced vouchers and the day book |
| 26 | | **Financial statements** (new) | Profit and loss, balance sheet, cash flow; daily, monthly, yearly reports |
| 27 | Admin | **Finance settings** (new) | Invoice format with live preview; roles and permissions |
| 28 | Super admin | Societies | Onboarding; tenant isolation |

Phone layouts (bottom tab bar for residents and staff) are in screenshots 47–49.

## Running the demo yourself

1. Start SQL Server and create an empty `MeterMaestroDB` (see [RUN.md](../RUN.md)).
2. Run `start-backend.cmd` (demo profile) and `start-frontend.cmd`.
3. Run `npm run seed:demo` once on the empty database.
4. Open http://localhost:9002 and sign in with any account below (password `password`).

| Role | Email |
|---|---|
| Society admin (Ashiana Greens) | `admin@soca.com` |
| Staff | `staff@soca.com` |
| Resident, A-101 | `res1@soca.com` (also `res2`…`res5@soca.com`) |
| Platform super admin | `super@platform.com` |
| Finance: accountant, billing user, viewer | `accountant@soca.com`, `billing@soca.com`, `viewer@soca.com` |
| Second society (Palm Meadows) | `admin@socb.com`, `staff@socb.com`, `res1@socb.com` |

To regenerate the recording and screenshots, reset and seed the database, then run `npm run demo:record`.
