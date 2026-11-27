# MeterMaestro 2.0 — demo

| File | What it is |
|---|---|
| `MeterMaestro-walkthrough.webm` | A 1.5-minute recorded walkthrough of all four roles, with on-screen captions (1440×900). Opens in Chrome, Edge, Firefox or VLC. |
| `screenshots/01…43-*.png` | Full-page screenshots of every screen: sign-in (1), admin (18), staff (10), resident (11, two in dark theme), mobile (2), platform (1) |

Both were produced from a freshly seeded database by `tests/e2e/demo.spec.ts`.

## Walkthrough script

| # | Role | Screen | What it shows |
|---|---|---|---|
| 1 | — | Sign in | One sign-in page for every role; demo-account shortcuts (local only) |
| 2 | Admin (Ritu Sharma) | Overview | Society totals, readings and flagged count, common tasks; grouped navigation |
| 3 | | Units → Manage residents | Residents and relationships, edited in place |
| 4 | | Meters | Type, unit and last-reading columns (blank in v1) |
| 5 | | Readings (flagged) | Low readings flagged for review; the link opens pre-filtered |
| 6 | | Bill items | Rates, basis, GST flag (now saved correctly) |
| 7 | | Transactions | Server-side search, *Mode = Cash* filter |
| 8 | | Billing settings · Society modules · Integrations | All six settings saved; module switches; real API keys and Swagger link |
| 9 | | Notifications | Compose "Water supply interruption" to all residents, then send |
| 10 | | Support desk | Assign tickets to staff |
| 11 | Staff (Manoj Kumar) | Overview | Reading work, estimate, flagged readings |
| 12 | | Enter reading | AG-EM-A-201: previous reading shown, 6342.5 kWh saved |
| 13 | | Generate bills | A-101 → bill document (GSTIN, line items, CGST/SGST, amount in words), PDF downloaded |
| 14 | | Monthly run | Complex totals; owner-less units excluded with the reason |
| 15 | | Bookings | Approve "Daughter's birthday" (resident shown by name and unit) |
| 16 | Resident (Anil Verma, A-101) | Overview | Current bill, latest reading, usage chart (one accent), recent bills |
| 17 | | Bills | Open a bill (the same document as staff see) |
| 18 | | Statement · Usage · Pay · Amenities · Community · Help | The ledger (crashed in v1), meter history, payment, bookings, channels, requests |
| 19 | | Notification bell | The admin's notice from step 9 has arrived live |
| 20 | | Theme | Dark theme and back |
| 21 | Super admin | Societies | Onboarding; tenant isolation |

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
| Second society (Palm Meadows) | `admin@socb.com`, `staff@socb.com`, `res1@socb.com` |

To regenerate the recording and screenshots, reset and seed the database, then run `npm run demo:record`.
