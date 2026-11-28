# MeterMaestro 2.0 — UI/UX guide

The interface follows the [unslop](https://github.com/heydamir/unslop) principles: a product UI should
look made for its domain, not produced from a template. This guide records the decisions so new
screens stay consistent. The source of truth for values is `src/app/globals.css`. Screens:
`demo/screenshots/`.

## 1. Direction

| | |
|---|---|
| Product | Billing, meter readings and community operations for Indian housing societies |
| Users | Society admins (desk, daily), field staff (often on phones), residents (occasional, mobile) |
| Character | Precise, calm, ledger-like. A tool people trust with money |
| World | Utility meters, paper maintenance bills, account statements |
| Signature | Identifiers (meter serials, bill numbers, short IDs) set in **Geist Mono on a hairline tag** (`IdTag`) |

What we avoid, and why:

| Avoided | Instead |
|---|---|
| Gradients, glows, glassmorphism, coloured shadows | Flat surfaces separated by hairline borders and surface steps |
| Purple/blue "AI" palette, several competing accents | One brand teal (kept from v1's `#009688`, darkened for contrast) |
| Greeting headlines ("Welcome back, Ritu!"), emoji, exclamation marks | The page's subject as the title ("Overview", "Unit A-101"), sentence case, plain verbs |
| Big coloured status pills | A quiet dot plus a label (`StatusBadge`) |
| Decorative stat walls and several charts per page | A few numbers that drive action, and one main chart with one accent colour |
| "No data" placeholders, fake numbers | Honest empty states that say what will appear and how to make it appear |
| Spinners over whole pages | Row skeletons in place; buttons show their own loading state |

## 2. Tokens

### Colour

| Role | Light | Dark | Use |
|---|---|---|---|
| `background` | `#fafafa` | `#141415` | App canvas |
| `card` | `#ffffff` | `#19191b` | Cards, dialogs, menus |
| `raised` | `#f4f4f5` | `#232325` | Table headers, avatars, inset wells |
| `foreground` | `#171717` | `#ededed` | Primary text |
| `subtle` | `#525252` | `#a1a1a6` | Secondary text, inactive nav |
| `muted-foreground` | `#6b6b6b` | `#85858b` | Labels, hints, captions |
| `border` | 8% of text colour | 8% | Every divider and outline |
| `input` | 16% | 16% | Form control borders |
| `primary` | `#0f766e` | `#2dd4bf` | Primary buttons, links, focus ring, the chart accent. **Sparingly** |
| `destructive` / `success` / `warning` / `info` | `#dc2626` / `#15803d` / `#b45309` / `#1d4ed8` | `#e5484d` / `#4cc38a` / `#f5a524` / `#7aa7ff` | Status dots, errors, flagged values |

Every text/background pair meets WCAG 2.1 AA, which axe-core checks in E2E `A11Y-01…03`.

### Type

* **Geist** for UI and **Geist Mono** for identifiers, numbers in bills and chart axes.
* Base size 14 px. Page title 30/600 tight; section title 15/600; body 14; labels and help text 12–13.
* Tabular numerals for money and kWh (`tabular-nums`).

### Space, shape, depth, motion

* 4 px grid: control height 36 px (32 px compact), card padding 20 px, page gutters 16/24/32 px by breakpoint.
* Radii 6 / 8 / 12 / 14 (`sm` controls, `md` buttons and menus, `lg` cards, `xl` dialogs).
* Depth comes from surface steps and borders. Light theme uses one soft card shadow; dark uses none.
* One easing curve, `cubic-bezier(0.22, 1, 0.36, 1)`. Durations: 150 ms for hover and colour, 200–360 ms for
  enter animations. `prefers-reduced-motion` disables motion.

## 3. Layout

* **Shell**: a 248 px sidebar with grouped navigation (Property, People, Finance, Engagement,
  Configuration for admins) and a 56 px top bar holding search (Ctrl/⌘ + K), the bell and the
  account menu. On small screens the sidebar becomes a sheet behind the menu button. Residents and
  staff also get a bottom tab bar with their four main destinations plus *More* (§7). Content is
  capped at 1440 px.
* **Page**: `PageHeader` (title, one-line description, primary action on the right) → content in
  `Section` cards. Grids align to the top (`items-start`), so cards never stretch to fill space.
* **Tables**: `DataTable` with a search and filter toolbar, row
  actions in a `…` menu labelled "Actions for {row}", and server pagination where the API pages.
  On narrow screens tables scroll horizontally inside their card instead of breaking the page.
* **Forms**: one column in dialogs and two columns on wide pages. The label sits above the control;
  required fields show a quiet `*` (outside the label, plus `aria-required`). Help text sits below
  and is replaced by the error when validation fails.
* **Bill document**: a print-faithful A4 layout, the same component in every portal, with Print and
  Download PDF (multi-page).

## 4. Components (where to find them)

| Need | Component |
|---|---|
| Buttons (primary, secondary, outline, ghost, destructive, link; loading state) | `components/ui/button.tsx` |
| Inputs, textarea, select, checkbox, switch | `components/ui/input.tsx`, `select.tsx`, `toggles.tsx` |
| Form fields with label, error and ARIA | `components/ui/form.tsx` |
| Dialog, sheet, dropdown menu, tooltip | `components/ui/dialog.tsx`, `menu.tsx` |
| Card, badge, table, skeleton, separator | `components/ui/primitives.tsx` |
| Page header, section, stat, definition list, empty/error/loading states, ID tag | `components/shared/page.tsx` |
| Status badges and the status → label/tone maps | `components/shared/status.tsx` |
| Data table, search, pagination | `components/shared/data-table.tsx` |
| Confirm and form dialogs | `components/shared/dialogs.tsx` |
| Toasts | `lib/notify.ts` (sonner) |

## 5. Writing

* Sentence case everywhere: "Generate bills", not "Generate Bills".
* Use plain verbs on buttons, and name the object: "Add unit", "Save reading", "Delete meter".
* Toast titles state the outcome ("Reading saved", "Bill generation failed for unit B-102"). The
  description adds the reason from the server or the next step.
* Confirmations name the consequence: "This reading is lower than the last one. Saving it marks the
  reading as flagged for review."
* Show statuses the way people read them. Bills that are `GENERATED` or `SENT` appear to residents as **Due**.
* Never show a raw UUID as a name. Use people's names, unit numbers, or a short mono ID tag.

## 6. Accessibility

* Keyboard: a skip link to `#main`, a visible focus ring (2 px teal), focus trapped in dialogs, and
  every menu and select usable with arrow keys (Radix primitives).
* Screen readers: landmarks (`nav "Main"`, `main`), labelled icon buttons, `aria-current` on the
  active nav item, `role="alert"` on field errors, `aria-busy` while loading, and accessible names on
  charts (`role="img"` with a summary).
* Colour is never the only signal. Every status dot has a text label, and flagged readings say "Flagged".
* Checked automatically by axe-core in E2E (WCAG 2.1 A/AA), with 0 serious or critical violations.

## 7. Patterns added after the market review

Background and sources: [MARKET-RESEARCH.md](MARKET-RESEARCH.md).

| Pattern | Rule | Where |
|---|---|---|
| **Command palette** | Ctrl/⌘ + K anywhere, or the search box in the top bar. Groups in a fixed order (Actions, Pages, People, Preferences). People appear only once the user types. Arrows, Enter and Escape. The empty result suggests what to type. Combobox/listbox ARIA. | `components/layout/command-palette.tsx`, `lib/commands.ts` |
| **Bottom tab bar** | Phones only (`< lg`), for portals with `mobileTabs` in `navigation.ts`. Four destinations plus *More* (opens the full menu). Active tab in the accent colour. Respects disabled modules and the safe-area inset. Toasts sit above it. | `app-shell.tsx` |
| **Progress bar** | A thin 6 px track (`raised`) with an accent fill. Use it only for one headline ratio per page (collection rate, round progress), always with a text value and an accessible name. | Collections, Reading round |
| **Segmented filter** | Buttons with `aria-pressed` inside a hairline group. Each shows its count. Use it for 2–4 mutually exclusive views of the same list. | Collections, Reading round |
| **Inline row entry** | For repetitive data entry, put the input in the row. Enter saves and moves focus to the next row. Validation and consequences ("Lower than the last reading … will be flagged") sit under the input. A risky save needs a second, relabelled click ("Save as flagged"). | Reading round |
| **Follow-up lists** | Sort by urgency first (overdue → part-paid → due → the rest), then naturally by unit number. Primary row action visible; secondary actions in the row menu. | Collections |
| **Documents** | Bills and receipts share one print surface (white, black text, hairline boxes) with Print and Download PDF. Identifiers (bill and receipt numbers, cheque numbers) in mono. | `bill-document.tsx`, `payments/receipt.tsx` |
| **Export** | "Export CSV" in the page header or toolbar. It exports every matching row with the current filters, says so in the toast, and says if the list was capped. | `components/shared/export-button.tsx`, `lib/csv.ts` |
| **Settings in context** | Personal preferences live next to what they affect (notification channels sit beside the inbox), not on a separate settings page. | Notifications |

## 8. Checklist for a new screen

- [ ] The title names the subject, not a greeting. One-line description.
- [ ] Uses shared components and no hard-coded colours (tokens only).
- [ ] Loading (skeleton), empty (honest), error (with retry) and success (toast) states.
- [ ] Forms use zod plus field helpers; errors read well; required fields are marked.
- [ ] Works at 390 px width; tables scroll inside their card.
- [ ] Keyboard-only pass, and axe passes.
- [ ] Copy is sentence case, with no exclamation marks and no raw IDs.
