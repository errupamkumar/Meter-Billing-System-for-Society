# Market research and UX enhancements

This review looked at how leading society-management, property-management and utility meter-reading
products handle the jobs MeterMaestro does, compared MeterMaestro 2.0 against them, and records what
was built as a result. Business rules are unchanged: every enhancement uses endpoints the backend
already had.

*Research date: 27 November 2026. Sources are listed at the end. Most material is vendor-published;
claims are treated as patterns, not as verified performance figures.*

## 1. Who we compared against

| Segment | Products | Why they matter |
|---|---|---|
| Indian society apps | ADDA, MyGate, NoBrokerHood, ApnaComplex, SocietyConnekt (Saraswat Bank) | Same users (RWAs, committees, residents), same rules (GST, maintenance bills, cheques) |
| Property management | AppFolio, Buildium, Rent Manager | Mature resident portals and collections workflows |
| Utility meter reading | Temetra, Esri-based utility apps, field-audit tools | How field staff capture readings quickly and correctly |
| B2B SaaS patterns | Linear, Notion, Stripe-style dashboards (via design-pattern write-ups) | Navigation and power-user efficiency |

## 2. Findings

### 2.1 Collections are the centre of society software

Every Indian society product leads with dues collection:

* **Defaulter and outstanding reports** on demand: ApnaComplex says it can produce a defaulters report at any time and send it to members on a schedule. SocietyConnekt lists an outstanding (defaulter) report and notices for long-term non-payers.
* **Reminders** by in-app message, email, SMS or push, often scheduled around the due date (ApnaComplex, MyGate, TJSB's society portal).
* **Offline payments with receipts**: cash, cheque and NEFT are normal in Indian societies. SocietyConnekt automates receipts across "more than four" payment modes, and MyGate stresses reconciliation of payments against invoices.
* Resident portals (AppFolio) put **balance owed + Pay now** on the home view, with payment history next to it.

**MeterMaestro 2.0 before this update:** bills could be generated and paid online, but there was no
view of who had not paid. Staff could not record a cheque or cash payment, even though
`POST /api/payments/record` had existed since v1. A daily scheduler reminded residents *before* the
due date, but nobody could follow up an unpaid bill by hand, and there were no receipts.

### 2.2 Field reading is a route, not a form

Utility meter-reading tools organise work as **routes in reading order**:

* Supervisors assign a route sequence so that meters appear in walking order.
* A municipal case study found that a **map view roughly doubled the time per meter**, which favours ordered lists.
* **Validation happens in the moment**: range checks against the last reading, and explicit exception flags.
* Field apps show **progress** (what is assigned and done) and are used on phones.

**MeterMaestro 2.0 before this update:** one reading at a time. Staff picked a meter from a
dropdown, saved, and picked the next one. There was no progress view and no route order.

### 2.3 Navigation: visible beats hidden on phones, and power users expect search

* Nielsen Norman Group found that **hidden navigation (hamburger) hurts discoverability** on mobile. A bottom bar for the top destinations plus "More" is the common recommendation, and one study's users preferred a bottom bar over a hamburger.
* In B2B SaaS, the **Ctrl/⌘ + K command palette** is described as close to standard (Linear, Notion). It is expected to return mixed results (pages, records, actions), work entirely from the keyboard, and show helpful empty states.

**MeterMaestro 2.0 before this update:** residents and staff on phones had only the drawer, and there was no global search.

### 2.4 Residents choose how they are reached

Society apps send notices "by email, SMS or flash" (ADDA) and reminders on several channels. Users
need control over those channels. The backend already had per-user channel preferences
(`/api/notifications/preferences`) without a screen.

### 2.5 Data leaves the system

Committees and auditors work in spreadsheets. Vendors advertise "audit-ready reports". The minimum
expectation is CSV export of what a table shows, with the filters applied.

### 2.6 What reviewers complain about

User reviews of the market leaders are mixed, and the sources disagree sharply on ratings. We could
not verify specific complaints about clutter or ads. MeterMaestro's existing direction is calm,
ledger-like and free of ads and upsells. We kept it, and added capability without adding noise.

## 3. Gap analysis

| Capability | ADDA / MyGate / ApnaComplex | AppFolio / Buildium | MeterMaestro before | MeterMaestro now |
|---|---|---|---|---|
| Who has not paid (defaulters) | ✓ | ✓ | — | **Collections board** |
| Collection rate, outstanding | ✓ | ✓ | — | **✓** |
| Record cash / cheque / NEFT | ✓ | ✓ | API only | **Record payment dialog** |
| Payment receipts | ✓ | ✓ | — | **Printable receipt + PDF** |
| Payment reminders | ✓ | ✓ | Automatic before the due date only | **Plus manual follow-up per unit and in bulk** |
| Online payment | ✓ | ✓ | ✓ (Razorpay) | ✓ |
| Route-ordered reading entry | utility tools | — | — | **Reading round** |
| Reading validation in the moment | utility tools | — | single form | **Inline, per meter** |
| Global search / command palette | some | some | — | **Ctrl+K** |
| Mobile bottom navigation | ✓ (native apps) | ✓ | drawer only | **Tab bar for residents and staff** |
| Notification channel choice | ✓ | ✓ | API only | **Settings on the inbox page** |
| CSV export | ✓ | ✓ | — | **Collections, transactions, readings** |
| Visitor / gate management | ✓ | — | — | Out of scope (no backend) |
| Auto-pay / scheduled payments | — | ✓ | — | Backlog (needs gateway mandate support) |

## 4. What was built

| # | Enhancement | Where | Research basis | Backend |
|---|---|---|---|---|
| E-01 | **Collections board**: collection rate, collected, outstanding, units to follow up; unpaid-first list with All / Unpaid / Paid / Not billed filters and search | `/admin/collections`, `/staff/collections` | §2.1 | Existing: eligible-units, bill, payments-for-bill, units |
| E-02 | **Record payment** (cash, cheque, bank transfer) with outstanding pre-filled, mode-specific reference label ("Cheque number", "UTR"), date not in future, overpayment note | Collections rows | §2.1 | Existing `POST /api/payments/record` (server updates status and ledger) |
| E-03 | **Payment reminders** to the unit owner, per unit or "Remind N unpaid" with confirmation | Collections | §2.1 | Existing `POST /api/notifications` (target USER) |
| E-04 | **Receipts**: printable receipt with receipt number, company, unit, bill, mode, reference and receiver; PDF download | Resident *Pay* history, admin *Transactions* | §2.1 | Existing payment and bill data |
| E-05 | **Reading round**: meters in route order (building → unit, common meters last), inline validation, usage preview, Enter to save and move on, lower readings need a second confirmation, monthly progress | `/staff/reading-round` (now the staff overview's main action) | §2.2 | Existing `POST /api/meters/{id}/readings` |
| E-06 | **Command palette** (Ctrl/⌘ + K, or the search box in the top bar): pages, quick actions per role, residents by name (admins), theme, sign out | All portals | §2.3 | Existing residents list |
| E-07 | **Bottom tab bar on phones**: Overview, Bills, Pay, Amenities + More for residents; Overview, Reading round, Collections, Bookings + More for staff. Hidden for disabled modules | Resident and staff portals | §2.3 | — |
| E-08 | **Notification channels**: in-app (always on), push, email, SMS, WhatsApp switches with honest copy about provider setup | Notifications page, all portals | §2.4 | Existing `GET/PUT /api/notifications/preferences` |
| E-09 | **CSV export** of all matching rows (up to 1,000, with a message if capped), Excel-safe (UTF-8 BOM, formula neutralised) | Collections, Transactions, Readings | §2.5 | Existing search endpoints |
| E-10 | Smaller fixes found while testing: toasts sit above the mobile tab bar; notification items' accessible names match their visible text (WCAG 2.5.3) | — | — | — |

Design rules from [UI-UX-GUIDE.md](UI-UX-GUIDE.md) still apply: one accent (the collection-rate and
round-progress bars use it), quiet status dots, sentence-case copy without exclamation marks, and
honest empty states ("Every meter here is read for this month").

## 5. Recommended next steps (need backend or product decisions)

1. **Aggregate collections endpoint**: the board assembles data from per-bill requests. That is fine
   for a few hundred units, but a single `GET /api/collections?complexId&year&month` would scale better.
2. **Overdue reminders**: `BillReminderScheduler` already reminds residents before the due date, using one
   platform-wide window. Automatic reminders *after* the due date, and a window per society, would
   complete the cycle.
3. **Ageing buckets** (0–30, 31–60, 61–90, 90+ days) across periods: needs a per-unit balance endpoint.
4. **Offline reading round** (PWA cache + sync queue) for basements with no signal.
5. **Photo evidence** on readings: needs file storage and a reading-attachment field.
6. **Auto-pay / UPI mandates**: needs Razorpay subscriptions support.
7. Fix pre-existing defect **D-06** (bill-number collisions) before societies rely on bulk generation.

## 6. Addendum (November 2026): billing to an industry standard

The trigger was a client's own Excel template and printed bill. MeterMaestro now meets or exceeds
the common billing feature set of MyGate, NoBrokerHood and ADDA, from configuration alone:

| Market capability | MeterMaestro |
|---|---|
| Charge heads per sq ft, fixed or metered, at different periodicities | Charge heads with basis, rate period (month, quarter, half-year, year) and applicability |
| Non-occupancy as a % of service charges for tenanted units | `PERCENT_OF_HEAD` + `TENANT_OCCUPIED`; warns above the 10% Maharashtra cap |
| Per-unit exceptions (parking slots, exemptions) | Unit charges |
| Interest: flat %, annual rate monthly or daily, fixed; grace period | Bill format and rules; warns above 12% a year (Maharashtra 2026 rules) and above the society's own limit |
| Society-specific bill numbering per financial year | Token format (`{SEQ}/{FY}`, …) with a collision-free per-society counter |
| Society-standard printed bill (particulars, interest, outstanding, words, notes, bank details, signatory) | Society standard layout with every text configurable, and a live preview |
| GST on or off per society, rounding to the rupee | Profile switches; round-off posted to the books |
| Printable vouchers for the society file | Voucher print with Prepared by, Passed by and Receiver boxes |

Better than the reviewed products:

- **Compliance warnings before the bill run**, not after a member complains.
- **A live bill preview** while editing rules.
- **Double-entry books** updated by every bill and receipt.
- **Bills that can't be mis-numbered.**

Gaps that remain:

- Arrears split by head.
- Quarterly advance billing.
- UPI auto-pay mandates.

Compliance figures used (secondary sources; check the gazette and each society's bye-laws):

- 12% a year simple interest cap and 10% non-occupancy cap (Maharashtra Co-operative Societies
  (Amendment) Rules, 2026).
- Sinking fund at least 0.25% and repairs at least 0.75% of construction cost a year (model
  bye-laws).

## Sources

- [ADDA – The Community Super App (App Store)](https://apps.apple.com/us/app/-/id753845888)
- [ADDA Community Manager (App Store)](https://apps.apple.com/us/app/id1049281748)
- [ADDA apartment management app features (Housing.com)](https://housing.com/news/adda-apartment-management-app/)
- [ADDA society billing software](https://ind.adda.io/society-billing-software)
- [ADDA Books](https://ind.adda.io/adda-books)
- [ADDA blog: recovery of dues](https://blog.ind.adda.io/?p=21876)
- [MyGate vs NoBrokerHood (MyGate)](https://mygate.com/nobrokerhood-vs-mygate)
- [MyGate society billing software features](https://mygate.com/society-billing-software/features/)
- [MyGate: digital payments auto reconciliation](https://mygate.com/blog/housing-society/digital-payments-auto-reconciliation/)
- [NoBrokerHood RWA management software](https://www.nobrokerhood.com/solutions/rwa-management-software)
- [NoBrokerHood smart billing and finance management](https://www.nobrokerhood.com/blog/smart-billing-and-finance-management/)
- [ApnaComplex society accounting software](https://www.apnacomplex.com/society-accounting-software)
- [ApnaComplex vs MyGate (Techjockey)](https://www.techjockey.com/compare/apnacomplex-vs-mygate-security-management)
- [10 best society management apps in India (NoBroker)](https://www.nobroker.in/blog/society-management-apps/)
- [SocietyConnekt billing and accounting (Saraswat Bank)](https://societyconnekt.saraswat.bank.in/billing-accounting)
- [TJSB society portal features](https://tjsbsociety.tjsb.bank.in/Feature)
- [MyGate reviews (Capterra)](https://www.capterra.com/p/212555/MyGate/reviews/)
- [MyGate reviews (G2)](https://www.g2.com/products/mygate/reviews)
- [MyGate app review analysis (Kimola)](https://kimola.com/reports/explore-in-depth-mygate-app-review-analysis-google-play-en-us-153840)
- [MyGate vs NoBrokerHood (SpotSaaS)](https://www.spotsaas.com/compare/mygate-vs-nobrokerhood)
- [AppFolio online portal overview](https://www.appfolio.com/help/online-portal-overview)
- [Buildium resident experience](https://www.buildium.com/features/resident-experience-software/)
- [Rent Manager resident app](https://rentmanager.com/resident-app)
- [RealPage: rent collection software tools](https://www.realpage.com/blog/essential-rent-collection-software-tools/)
- [Esri: in-house meter reading system (water utilities)](https://www.esri.com/en-us/industries/blog/articles/development-and-impact-of-an-in-house-esri-based-meter-reading-system)
- [Temetra Mobile (App Store)](https://apps.apple.com/us/app/-/id1482036923)
- [Oracle Field Service: offline vs online mode](https://docs.oracle.com/en/industries/energy-water/cloud-integrations/24b/ccs-ofs-setup-guide/CCS-OFS-SETUP-GUIDE/Setup_Guide_Additional_OFS_Configurations.04.09.html)
- [Tarkie: meter reading and field audit app](https://www.tarkie.com/?p=6111)
- [NN/g: navigation on mobile, even with a hamburger](https://www.nngroup.com/articles/find-navigation-mobile-even-hamburger/)
- [Smashing Magazine: bottom navigation on mobile web](https://smashingmagazine.com/2019/08/bottom-navigation-pattern-mobile-web-pages)
- [Waikato: hamburger vs bottom bar on mobile eCommerce](https://researchcommons.waikato.ac.nz/entities/publication/3fa280bc-9c78-4449-b83c-6a39e93ee191)
- [The rise of Cmd+K (SaaSFrame)](https://www.saasframe.io/blog/the-rise-of-cmd-k-why-every-saas-needs-a-search-modal-in-2026?1547ecc4_page=1)
- [SaaS search and command palette UX patterns](https://www.saasui.design/blog/saas-search-command-palette-ux-patterns)
- [Designing efficient data tables for SaaS (UX Collective)](https://uxdesign.cc/designing-efficient-data-tables-for-saas-platforms-9137835475b3)
- [7 SaaS UI design trends 2026](https://saasui.design/blog/7-saas-ui-design-trends-2026)
- [Maharashtra overhauls co-operative housing society rules (TaxGuru)](https://taxguru.in/corporate-law/maharashtra-overhauls-co-operative-housing-society-rules.html)
- [Maharashtra Co-operative Societies (Amendment) Rules, 2026 (KS&K)](https://ksandk.com/real-estate/maharashtra-co-operative-societies-amendment-rules-2026/)
- [MCS Rules 2026 bring major changes to society charges (Free Press Journal)](https://www.freepressjournal.in/mumbai/mumbai-housing-society-queries-mcs-rules-2026-bring-major-changes-to-society-charges-flat-transfers)
- [Maharashtra new CHS rules: what you need to know (Moneylife)](https://www.moneylife.in/article/maharashtra-new-coop-housing-society-chs-rules-what-you-need-to-know/80979.html)
- [Calculating repair and sinking fund (Moneylife)](https://moneylife.in/article/housing-society-problems-and-solutions-calculating-repair-and-sinking-fund-and-adding-property-tax-to-maintenance/71120.html)
- [Society maintenance charges buyers should know (Housing.com)](https://housing.com/news/maintenance-charges-that-buyers-need-to-be-aware-of)
- [Society maintenance charges rules, Maharashtra (NoBroker)](https://nobroker.in/home-loan/society-maintenance-charges-rules-maharashtra)
- [Sahakarsutra infoseries: sinking fund](https://sahakarsutra.blogspot.com/2018/03/sahakarsutra-infoseries-how-to.html)
