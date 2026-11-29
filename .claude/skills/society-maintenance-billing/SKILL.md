---
name: society-maintenance-billing
description: Domain rules and the configuration-only workflow for housing-society maintenance billing in MeterMaestro. Use when onboarding a society from its Excel sheet or a sample bill, changing how bills are calculated, numbered or printed, adding a charge type, or answering "can MeterMaestro bill like this?".
---

# Society maintenance billing

MeterMaestro bills every society from **configuration**, never from society-specific code. If a
society's bill can't be reproduced by configuration, extend the configuration model (a new basis,
rule or field that any society could use). Never special-case a society, its name, or its numbers.

## Where things live

| Concern | Backend | Frontend (Finance → …) |
|---|---|---|
| Charge heads (what is charged, how) | `model/BillItemConfig` (`CalculationBasis`, `RatePeriod`, `Applicability`, `baseConfigId`), `service/BillingConfigService.validate` | Charge heads — `features/billing/bill-items-page.tsx` |
| Per-unit exceptions | `model/UnitChargeOverride`, `service/UnitChargeService` | Unit charges — `unit-charges-page.tsx` |
| Numbering, dates, interest, GST, rounding, layout, print text, limits | `model/BillingProfile` (one row per society; defaults when absent), `service/BillingProfileService` (+ `warnings()`) | Bill format and rules — `bill-format-page.tsx` |
| Calculation | `service/BillingService.calculateLineItems` / `calculateFinancialSummary`, pure helpers in `service/billing/` (`BillMath`, `AmountInWords`, `BillNumberFormat`) | preview mirrors in `features/billing/bill-format.ts` |
| Printed bill | — | `bill-document.tsx` (GST invoice) and `society-bill.tsx` (society standard) |
| Books | `finance/service/MaintenanceSyncService` posts bills (incl. round-off) and receipts | — |

Keep `bill-format.ts` in step with the Java helpers: same numbering tokens, FY label, interest label
and Indian amount-in-words. Both sides have unit tests on the same figures.

## Calculation rules (what the engine does)

1. **Applicability** first: `TENANT_OCCUPIED` applies only when any unit resident is a `TENANT`;
   `OWNER_OCCUPIED` the opposite. Not applicable → a zero line if `showZeroLines`, else nothing.
2. **Unit override:** `excluded` → zero line or nothing; `amount` → that amount replaces the
   calculation.
3. **AREA / FIXED_AMOUNT:** `rate × (area or 1) ÷ ratePeriod.months()`, then `lineRounding`.
   ₹2.50/sq ft/year on 370 sq ft → 77.08 → **77** with NEAREST_RUPEE.
4. **PERCENT_OF_HEAD** is a second pass: `rate % of` the base head's amount *on this bill*. The base
   must be a different, non-percentage head (no chains); the rate must be 0–100.
5. **GST** only when the head is taxable **and** `profile.gstApplicable`.
6. **Outstanding** = last bill's amount due − payments against it. A negative value is a credit.
7. **Interest** on outstanding when the previous bill is unpaid after `dueDate + interestGraceDays`,
   as of this bill's date:

   | Method | Interest |
   |---|---|
   | `FLAT_PERCENT` | legacy Billing settings late fee % |
   | `ANNUAL_RATE_MONTHLY` | outstanding × rate ÷ 100 ÷ 12 |
   | `ANNUAL_RATE_DAILY` | outstanding × rate ÷ 100 × days ÷ 365 |
   | `FIXED_AMOUNT` | the fixed amount |

   Then `interestRounding`. 1628 at 21% → 28.49 → **28**.
8. **Total** = outstanding + interest + current charges (+ GST), then `totalRounding`; the
   difference is `roundOff` and is posted to the Round off account.
9. **Bill number** from `billNumberFormat`; the `{SEQ}` counter is per society (`SequenceService`,
   series `BILL:{fy}` when the format has `{FY}`, else per year or global). The DB unique key is
   `(societyId, billNumber)`.
10. **Dates:** `FIRST_OF_PERIOD` dates the bill on the 1st of the billed month; `DAY_OF_MONTH` makes
    it due on that day (next month if already past).

Defaults reproduce the behaviour from before configuration existed:

| Setting | Default |
|---|---|
| Bill number | `{PREFIX}/{FY}/{UNIT}-{SEQ}`, prefix `ARG`, 4 digits |
| Interest | `FLAT_PERCENT` (late-fee %) |
| GST | on |
| Layout | `CLASSIC_GST` |

Don't change a default without a migration note in `docs/MIGRATION.md`.

## Onboarding a society from its Excel sheet or a sample bill

1. **Read the source.** List every printed line, rate, unit area, occupancy, the numbering scheme,
   the dates and the notes. Compute 2–3 units by hand from the sheet's formulas.
2. **Map each line to a charge head:**

   | Their line | Basis | Period | Applicability |
   |---|---|---|---|
   | Sinking / repair fund per sq ft per year | AREA | ANNUAL | ALL |
   | Service / maintenance charges, fixed | FIXED_AMOUNT | MONTHLY | ALL |
   | Parking (varies by unit) | FIXED_AMOUNT, standard rate 0 | MONTHLY | ALL, plus **Unit charges** per unit |
   | Non-occupancy | PERCENT_OF_HEAD of service charges (≤10% in Maharashtra) | — | TENANT_OCCUPIED |
   | Electricity | USAGE (meters) | — | ALL |
   | Interest / delayed payment | not a head: the profile's interest method | — | — |
   | "Outstanding" / "Arrears" | not a head: the engine brings it forward | — | — |

3. **Set Bill format and rules:** numbering (e.g. `{SEQ}/{FY}`, padding 1 for `139/26-27`), date and
   due rules, interest method, rate and label (`Interest@{RATE}%`), GST, rounding, layout
   `SOCIETY_STANDARD`, title, registration number, unit labels, notes, payee, bank details,
   signatory and footer.
4. **Prove it with a test.** Add a scenario to `ClientBillReproductionIntegrationTest` (or a sibling)
   that builds the society through the API and asserts the bill line by line, the total and the words.
   The reference scenario reproduces a real bill: 77 + 231 + 1200 + 0 + 120 + 28 interest + 1628
   outstanding = **3284**, "Rupees Three Thousand Two Hundred Eighty-Four Only".
5. **Demo data:** if useful, configure a seeded society like it in `scripts/seed-demo.mjs`.
   Palm Meadows (society B) is the reference.

## Market and compliance notes (India, 2026)

- **Maharashtra non-occupancy charges:** at most 10% of service charges (`maxPercentOfHead`
  warning).
- **Default interest:** the 2026 Maharashtra co-operative housing rules cap it at 12% simple a
  year; older bye-laws say 21%. The engine allows any rate but warns above 12% and above
  `maxInterestRateAnnual`.
- **Sinking fund:** typically ≥ 0.25% of construction cost a year, usually billed per sq ft.
- **GST:** societies with ≤ ₹7,500 per member per month (and turnover under ₹20 lakh) are usually
  exempt, so `gstApplicable=false` is common.
- **Competitors (MyGate, NoBrokerHood, ADDA):** they offer flat, percentage and daily interest, grace
  periods, and arrears consolidated or by head. The rules above cover these. Arrears split by head is
  not implemented yet; that would be a profile option and a layout change.

## Don'ts

- No `if (society == …)`, no society names, rates or bank details in code or migrations.
- Don't compute money in the browser for real bills. The frontend preview is illustrative; the
  server is the source of truth.
- Don't add a percentage head whose base is another percentage head.
- Don't change `BillingProfile` defaults without updating tests and `docs/MIGRATION.md`.
