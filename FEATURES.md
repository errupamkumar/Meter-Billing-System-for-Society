# MeterMaestro features

A plain-language guide to everything MeterMaestro does, for society committee members, office staff,
accountants and residents. Each feature says who uses it, where to find it and what it does.

The home page (`/`) explains what MeterMaestro does for a society. Everyone signs in at the same
page, `/login`. MeterMaestro then opens the right portal for your role:

| Portal | Who uses it | Home page |
|---|---|---|
| Administration | Society admins (chairman, secretary, manager) | `/admin/dashboard` |
| Operations | Office staff (meter readings, bookings, front desk) | `/staff/dashboard` |
| Finance and accounts | Treasurer, accountant, billing clerk, auditor, plus admins | `/finance/dashboard` |
| Resident | Flat and shop owners and tenants | `/user/dashboard` |

### Finding your way around (every portal)

- **Menu on the left.** Pages are grouped (for example Property, People, Finance). Click
  **Collapse** at the bottom to shrink the menu to icons for more room; MeterMaestro remembers
  your choice on that computer. On a phone, the menu opens from the ☰ button.
- **Switch portal.** Society admins also work in Finance and accounts. Click the MeterMaestro card at
  the top of the menu to switch between the two.
- **Where am I.** The bar at the top shows the path, for example *Administration › Property › Units*.
  Click a part of it to go back.
- **Your account.** Your name and email sit at the bottom of the menu. Click them to switch between
  light and dark theme or to sign out. The moon/sun button at the top also switches the theme.
- **Search.** Press Ctrl + K (⌘ + K on a Mac) to jump to any page or person.
- **Dashboard cards.** Each card shows the figure, and where there is history, a small line of recent
  values and a green or red chip with the change since the previous period (green means the change
  is good, for example lower expenses).

---

## Maintenance billing (Finance portal → Maintenance billing)

Every society bills differently. MeterMaestro has no society's rules built into its code. You set
your own rules on the screens below, and every bill follows them.

### Charge heads
**Who:** treasurer, accountant, admin. **Where:** Finance → Charge heads.

The lines on a maintenance bill, such as sinking fund, repair fund, service charges, parking,
non-occupancy charges or electricity. For each head you choose:

- **How it is calculated:**
  - **per sq ft** of the unit's area
  - a **fixed amount**
  - **metered usage** (electricity)
  - a **percentage of another head**, for example non-occupancy = 10% of service charges
- **How often the rate is stated:** a month, quarter, half-year or year. A yearly rate is billed
  monthly: ₹2.50 a year on 370 sq ft is ₹77 a month.
- **Which units pay it:** all units, owner-occupied only, or tenanted only.
- **GST** on or off, a **valid from / until** date, and the **print order** on the bill.

A head that is already used on bills cannot be deleted. Give it a "valid until" date instead.

### Unit charges
**Who:** treasurer, accountant, admin. **Where:** Finance → Unit charges.

Exceptions for particular units. A unit with two parking slots can pay ₹300 while everyone else pays
the standard rate, or a unit can be exempted from a head. Pick a charge head and you see every unit,
its standard monthly amount and any exception. **Back to standard rate** removes an exception.

### Bill format and rules
**Who:** treasurer, accountant, admin can change it. The billing clerk and auditor can only view it.
**Where:** Finance → Bill format and rules.

This screen decides how your bills look and behave. A **live preview** on the right shows a sample
bill as you type.

- **Bill numbers:** a format built from tokens.

  | Token | Becomes |
  |---|---|
  | `{SEQ}` | running number |
  | `{FY}` | financial year, e.g. 26-27 |
  | `{YYYY}` | year |
  | `{MM}` | month |
  | `{UNIT}` | unit number |
  | `{PREFIX}` | your prefix |

  `{SEQ}/{FY}` gives `139/26-27`. Numbering restarts each financial year, and two bills can never
  share a number.
- **Bill date:** the day bills are generated, or the 1st of the billed month.
- **Due date:** a number of days after the bill date, or a fixed day such as the 15th.
- **Interest on late payment:**
  - none
  - a late-fee % once per bill
  - an annual rate charged monthly (21% a year = 1.75% a month)
  - an annual rate for the exact days overdue
  - a fixed amount

  You can also set grace days. The printed label is yours too, e.g. "Interest@21%".
- **GST:** switch it off if your society is not registered. No bill then carries GST.
- **Rounding:** to paise or whole rupees, per line and for the total. Any difference is posted to
  "Round off" in the books.
- **Printed bill:**
  - the **Society standard** layout (particulars, interest, outstanding, total in words), or the
    **GST invoice** layout
  - title and registration number
  - unit labels, e.g. "Flat No" and "Shop No"
  - whether to print zero lines
  - who cheques are payable to, and bank details for transfers
  - numbered notes, the signature line ("For {SOCIETY}"), the signatory and the footer
- **Limits and warnings:** set your highest allowed interest rate and percentage charge. A yellow
  box warns you before a bill run if something looks wrong, for example 21% interest when the 2026
  Maharashtra rules cap it at 12%, or a non-occupancy charge above 10% of service charges. Warnings
  never block billing.
- **Tax, electricity and reminders:** the GST rate, late-fee %, electricity rate per kWh, days to
  pay and reminder days.

### Generate bills and Monthly run
**Who:** billing clerk, accountant, admin, staff. **Where:** Finance → Generate bills / Monthly run.

- **Generate bills:** pick a period and building, see each unit's status, and generate or
  regenerate one bill at a time.
- **Monthly run:** generate the whole society's bills for a month in one go, including shared
  electricity.

Each bill brings forward the unpaid balance as "Outstanding" and adds interest by your rules. It
also writes the total in words ("Rupees Three Thousand Two Hundred Eighty-Four Only") and posts to
the accounts automatically.

### Collections
**Who:** everyone in finance, admin, staff. **Where:** Finance → Collections.

One list of every unit for a month, with unpaid units first. It shows the collection rate,
outstanding and a status for each unit (paid, part paid, due, not generated). From a unit you can
view its bill, **record a payment** received at the office (cash, cheque, bank transfer, UPI) or
**send a reminder** to the owner. Export to CSV for the committee.

### Maintenance receipts
**Who:** everyone in finance, admin. **Where:** Finance → Maintenance receipts.

Every maintenance payment recorded, searchable by resident, mode and date, with a printable receipt.

---

## Finance and accounts (Finance portal)

### Dashboard
Income, expenses, profit or loss, outstanding dues and invoice counts for any period, each compared
with the previous period, with trend charts. Admins choose which cards appear.

### Invoices
Bills to outsiders, such as hall hire, rooftop rent or event parking. Each invoice can have GST
(CGST/SGST or IGST). You can save a draft, issue it, record receipts against it, cancel it and print
it. If approval is switched on, a manager must issue large invoices.

### Expenses
Society spending, such as security, housekeeping, electricity and repairs. An expense is either paid
straight away from cash or bank, or recorded as owed to a vendor and paid later. Amounts above the
approval limit need a manager.

### Customers and vendors
The people and companies you invoice or pay, with GSTIN, phone and address.

### Receivables and payables
Who owes the society money and whom the society owes, grouped by how overdue it is (0–30, 31–60,
61–90, 90+ days).

### Vouchers and day book
Every accounting entry, by day: receipts, payments, contra (cash ↔ bank) and journals. You can post
a manual journal, which must balance. A posted voucher can be cancelled with a reason but never
deleted. **Print voucher** gives a printable voucher with "Prepared by", "Passed by" and "Receiver's
signature" boxes for the society's voucher file.

### Chart of accounts and Ledger
The society's accounts (bank, cash, sinking fund, maintenance receivable, income and expense heads)
with opening balances. Open any account to see its ledger: every entry and the running balance.

### Financial statements and reports
- Profit and loss, balance sheet and cash flow, for any date or period.
- Trial balance.
- Daily, monthly and yearly summaries.
- Expense and invoice reports.

Everything can be compared with an earlier period. Statements always balance because every entry is
double-entry.

### Finance settings
- **Modules:** switch invoicing, expenses, accounting or reports on or off.
- **Dashboard cards.**
- **Invoice numbering and approval limits.**
- **Roles and permissions:** what the accountant, billing clerk, auditor and staff may do, for
  example "Generate maintenance bills" or "Configure maintenance charges, unit charges, bill format
  and rules".

Maintenance billing keeps working even when the accounting module is switched off.

---

## Administration portal

| Feature | What it does |
|---|---|
| Overview | Society snapshot and shortcuts to the jobs that need doing. |
| Companies, complexes, buildings, units | The property hierarchy. Units have an area (used for per-sq-ft charges) and residents (owner, tenant, family). |
| Meters and readings | Electricity meters for units and common areas, their readings, and readings flagged as unusual. |
| User accounts and residents | Sign-in accounts and their roles. Residents are linked to their units. |
| Billing and collections | One link into the finance portal, where all billing now lives (no duplicate pages). |
| Finance and accounts | Opens the finance portal. |
| Notifications and support tickets | Message residents; handle complaints and requests. |
| Society | Name and branding, and which modules are on (billing, payments, readings, bookings, community, support, accounting). |
| Integrations | API keys for other systems, and the Salesforce sync. |
| Societies | Platform owner only: onboard a new society. |

Old addresses such as `/admin/billing` and `/admin/transactions` still work and open the new page in
the finance portal.

## Operations portal (staff)

- **Reading round:** walk the building and enter every meter in order.
- **Enter a single reading** and **view readings.**
- **Collections, Generate bills, Monthly run:** the same billing tools, for office staff.
- **Bookings** (approve or reject amenity bookings), **support tickets**, **broadcast messages** and
  **notifications.**

## Resident portal

| Feature | What it does |
|---|---|
| Bills | Your bills in your society's format, with print and PDF. |
| Pay | Pay online when your society has switched on payments. |
| Statement | Every bill and payment with the running balance. |
| Usage | Your electricity readings and consumption. |
| Amenities | Book the hall, gym or guest room. |
| Community | Society channels and posts. You can edit or delete only your own posts. |
| Help | Raise and follow support tickets. |
| Notifications | Notices and payment reminders. |

---

## Security, in plain words

- **Your society only:** nobody can see or change another society's data, even with a guessed link.
  Such requests are answered "not found".
- **Your flat only:** residents see only their own unit's bills, payments, statement and meter.
- **Right person, right job:** office screens refuse residents, and finance actions follow each
  role's permissions.
- **Password guessing is stopped:** after 5 wrong passwords an account is paused for 15 minutes (and
  a single computer after 20).
- **Nothing silently deleted:** issued invoices, vouchers and bills are cancelled with a reason, never
  erased, so the books always reconcile.
