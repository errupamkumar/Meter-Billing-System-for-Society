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
| Signature | Identifiers (meter serials, bill numbers, short IDs) set in **Geist Mono on a hairline tag** (`IdTag`), and the **teal "meter line"**: the deep-teal gradient on the brand glyph and hero surfaces, and teal sparklines on KPI cards |
| Layout (Dec 2026) | A modern dashboard-template layout (in the spirit of MUI's dashboard template), built on our own Tailwind + Radix components: layered surfaces, a collapsible sidebar with a portal switcher and user card, a breadcrumb top bar, KPI cards with trend chips and sparklines |

What we avoid, and why:

| Avoided | Instead |
|---|---|
| Gradients behind body text, glows on controls, glassmorphism on content | Gradients only on the brand glyph, the primary call-to-action band, the landing hero and sparkline fills. Text on a gradient always sits on the fixed deep-teal `bg-brand-deep` (white on `#0f766e` is 5.5:1) |
| Purple "AI" palette, several competing accents | One brand teal (kept from v1's `#009688`, darkened for contrast). Charts add indigo and amber as series colours only |
| Greeting **titles** ("Welcome back, Ritu!"), emoji, exclamation marks | The page's subject as the title ("Overview", "Unit A-101"). A short greeting may sit in the description line |
| Saturated status pills with coloured text | Tinted chips: a soft tone background, a coloured dot, and text in the foreground colour (`StatusBadge`, `TrendChip`) so 12 px text always passes 4.5:1 |
| Trend chips or sparklines invented for decoration | Only from real series: the finance dashboard's period trend, a resident's bills and usage. Counts with no history (users, units) get an icon, not a fake trend |
| "No data" placeholders, fake numbers | Honest empty states that say what will appear and how to make it appear. Product previews on the landing and sign-in pages are clearly illustrations, never claims about customers |
| Spinners over whole pages | Pulsing skeletons in place; buttons show their own loading state |

## 2. Tokens

### Colour

| Role | Light | Dark | Use |
|---|---|---|---|
| `background` | `#f5f7fa` (cool slate) | `#0b0f17` (deep navy) | App canvas |
| `sidebar` | `#fbfcfd` | `#0d121b` | Sidebar, alternating landing sections |
| `card` / `popover` | `#ffffff` | `#111722` / `#151c28` | Cards, dialogs, menus |
| `raised` | `#eef1f5` | `#19212e` | Table headers, inset wells, neutral chips |
| `foreground` | `#0f172a` | `#e6eaf0` | Primary text |
| `subtle` | `#3f4b5c` | `#a8b2c1` | Secondary text, inactive nav |
| `muted-foreground` | `#5f6b7c` | `#8a95a8` | Labels, hints, captions |
| `border` | 9% of text colour | 9% | Every divider and outline |
| `input` | 18% | 18% | Form control borders |
| `primary` | `#0f766e` | `#2dd4bf` | Primary buttons, links, focus ring, active nav, first chart series |
| `selected` | 9% teal | 12% teal | Active nav item, selected rows |
| `chart-1` / `chart-2` / `chart-3` | `#0d9488` / `#6366f1` / `#d97706` | `#2dd4bf` / `#818cf8` / `#fbbf24` | Chart series (revenue, expenses, a third series) and sparklines |
| `destructive` / `success` / `warning` / `info` | `#dc2626` / `#15803d` / `#b45309` / `#1d4ed8` | `#f2555a` / `#4cc38a` / `#f5a524` / `#7aa7ff` | Status dots and chip tints, errors, flagged values |
| `bg-brand` / `bg-brand-deep` | teal gradient / fixed deep teal | lighter teal gradient / same deep teal | Gradient text in the hero / surfaces carrying white text or icons |

Every text/background pair meets WCAG 2.1 AA (lowest: muted text on `raised`, 4.8:1 light, 5.4:1 dark),
which axe-core checks in E2E `A11Y-01…08`, including the landing page in both themes.

### Type

* **Geist** for UI and **Geist Mono** for identifiers, numbers in bills and chart axes.
* Base size 14 px. Page title 28/600 tight; section title 15/600; KPI values 26–28/600 tight; body 14;
  labels and help text 12–13; sidebar group labels 11/600 uppercase.
* Tabular numerals for money and kWh (`tabular-nums`).

### Space, shape, depth, motion

* 4 px grid: control height 36 px (32 px compact), card padding 20 px, page gutters 16/24/32 px by breakpoint.
* Radii 6 / 8 / 12 / 16 (`sm` small chips, `md`/`lg` buttons, inputs and cards, `xl` dialogs and landing cards).
* Depth comes from surface steps and borders plus a soft two-layer card shadow in light theme
  (`--elev-card`); dark theme uses a faint ring instead. Floating layers (menus, dialogs, hover on
  linked cards) use `--elev-float`.
* Inputs show a teal border and a soft 4 px focus halo; buttons have a subtle inner highlight.
* One easing curve, `cubic-bezier(0.22, 1, 0.36, 1)`. Durations: 150 ms for hover and colour, 200–360 ms for
  enter animations. `prefers-reduced-motion` disables motion.

## 3. Layout

* **Public pages**: `/` is the landing page (server-rendered, almost no JavaScript: only the theme
  toggle and the session-aware "Sign in" / "Open your dashboard" button are client code). Sign-in is
  at `/login`; signed-in visitors are sent from `/login` to their portal.
* **Shell**: a 264 px sidebar (collapsible to a 76 px icon rail with tooltips, remembered per browser
  in `localStorage` `mm-sidebar`). Top: a **portal switcher** card (product, current portal; a menu
  when the person can enter more than one portal, e.g. admins → Finance). Middle: grouped navigation
  with uppercase group labels and a teal indicator on the active item. Bottom: *Collapse* and the
  **user card** (avatar, name, email; menu with theme and sign out). The 64 px top bar holds
  **breadcrumbs** (portal › section › page › New/Edit/Details, from `breadcrumbs()` in
  `navigation.ts`), search (Ctrl/⌘ + K), a theme toggle and the bell. On small screens the sidebar
  becomes a sheet behind the menu button. Residents and staff also get a bottom tab bar with their
  four main destinations plus *More* (§7). Content is capped at 1480 px.
* **Dashboards**: a row of KPI cards (`Stat`: label + icon, large value, trend chip, full-width
  sparkline, hint), then a two-column grid of sections. One highlight card per dashboard at most
  (deep-teal, white text, one action).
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
| Page header, section, stat (KPI card), definition list, empty/error/loading states, ID tag | `components/shared/page.tsx` |
| Sparkline (dependency-free SVG), trend chip, `percentChange` | `components/shared/sparkline.tsx` |
| Brand glyph and wordmark | `components/layout/brand.tsx` |
| Charts (recharts, loaded lazily: the library downloads only when a chart is on screen) | `features/finance/trend-chart.tsx`, `features/readings/usage-chart.tsx` (implementations in `*-impl.tsx`) |
| Landing page and its client islands | `features/landing/landing-page.tsx`, `features/landing/islands.tsx` |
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
- [ ] Forms use zod plus field helpers (the two-field sign-in form uses a tiny local validator so
      `/login` doesn't ship zod); errors read well; required fields are marked.
- [ ] Heavy libraries (charts, PDF) load lazily with `next/dynamic` or `import()` and keep their box size while loading.
- [ ] Trend chips and sparklines only from real series.
- [ ] Works at 390 px width; tables scroll inside their card.
- [ ] Keyboard-only pass, and axe passes.
- [ ] Copy is sentence case, with no exclamation marks and no raw IDs.
