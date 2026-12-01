/**
 * Public landing page ("/"). Server-rendered and static: the only client code is the theme toggle
 * and the session-aware sign-in button (./islands). Product visuals are built in code, not images,
 * so they stay sharp, follow the theme and cost no extra downloads.
 *
 * Copy rule: describe only what the product does today (see FEATURES.md). No invented customers,
 * testimonials or usage numbers.
 */
import Link from 'next/link';
import {
  ArrowRight,
  BadgeIndianRupee,
  BookOpenCheck,
  Building2,
  CalendarCheck,
  ChartNoAxesCombined,
  CircleCheck,
  ClipboardList,
  FileSpreadsheet,
  Gauge,
  Landmark,
  LockKeyhole,
  MessagesSquare,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  SlidersHorizontal,
  UserRound,
  Wrench,
} from 'lucide-react';
import { site } from '@/config/site';
import { BrandMark, BrandGlyph } from '@/components/layout/brand';
import { Sparkline } from '@/components/shared/sparkline';
import { AuthCta, ThemeToggleButton } from './islands';

const NAV = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#portals', label: 'Portals' },
  { href: '#faq', label: 'FAQ' },
];

// ------------------------------------------------------------------ hero visual
function HeroVisual() {
  const kpis = [
    { label: 'Collected this month', value: '₹4,82,350', chip: '+12.4%', series: [12, 18, 15, 22, 26, 24, 31, 35, 33, 41] },
    { label: 'Outstanding dues', value: '₹61,200', chip: '−8.1%', series: [40, 38, 41, 36, 33, 35, 30, 28, 27, 24] },
  ];
  return (
    <div className="relative mx-auto w-full max-w-[560px]" aria-hidden>
      <div className="absolute -inset-6 -z-10 rounded-[32px] bg-primary/10 blur-3xl" />
      <div className="overflow-hidden rounded-2xl border bg-card shadow-float">
        {/* window chrome */}
        <div className="flex items-center gap-1.5 border-b bg-raised/60 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="ml-3 truncate rounded-md border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground">finance / dashboard</span>
        </div>
        <div className="grid grid-cols-[120px_minmax(0,1fr)]">
          <div className="hidden flex-col gap-1.5 border-r bg-sidebar p-3 sm:flex">
            {['Dashboard', 'Collections', 'Receipts', 'Invoices', 'Ledger', 'Reports'].map((l, i) => (
              <span key={l} className={`rounded-md px-2 py-1.5 text-[11px] ${i === 0 ? 'bg-selected font-medium text-foreground' : 'text-muted-foreground'}`}>
                {l}
              </span>
            ))}
          </div>
          <div className="col-span-2 flex flex-col gap-3 p-4 sm:col-span-1">
            <div className="grid grid-cols-2 gap-3">
              {kpis.map((k, i) => (
                <div key={k.label} className="rounded-xl border bg-card p-3">
                  <p className="text-[11px] text-muted-foreground">{k.label}</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-[17px] font-semibold tabular">{k.value}</span>
                    <span className="rounded-full border border-success/25 bg-success/10 px-1.5 text-[10px] font-medium tabular">{k.chip}</span>
                  </div>
                  <Sparkline values={k.series} width={150} height={30} tone={i === 0 ? 'primary' : 'success'} className="mt-2 w-full" />
                </div>
              ))}
            </div>
            <div className="rounded-xl border bg-card p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium">Revenue and expenses</p>
                <span className="text-[10px] text-muted-foreground">Last 8 months</span>
              </div>
              <div className="mt-3 flex h-24 items-end gap-2">
                {[48, 62, 55, 70, 66, 82, 76, 94].map((h, i) => (
                  <div key={i} className="flex h-full flex-1 items-end gap-0.5">
                    <span className="flex-1 rounded-t-[3px] bg-chart-1" style={{ height: `${h}%` }} />
                    <span className="flex-1 rounded-t-[3px] bg-foreground/15" style={{ height: `${h * 0.62}%` }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* floating bill card */}
      <div className="absolute -bottom-8 -left-4 hidden w-60 rounded-xl border bg-card p-3.5 shadow-float sm:block lg:-left-10">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] text-muted-foreground">ARG/26-27/A-101-0007</span>
          <span className="inline-flex items-center gap-1 rounded-full border border-success/25 bg-success/10 px-1.5 text-[10px] font-medium">
            <span className="size-1.5 rounded-full bg-success" /> Paid
          </span>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">October bill · A-101</p>
        <p className="text-lg font-semibold tabular">₹6,355.00</p>
        <p className="mt-1 text-[10px] text-muted-foreground">Paid by UPI · receipt sent</p>
      </div>
      {/* floating reading card */}
      <div className="absolute -top-6 -right-3 hidden w-48 rounded-xl border bg-card shadow-float sm:block lg:-right-8">
        <div className="flex items-center gap-2 p-3">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Gauge className="size-4" strokeWidth={1.75} />
          </span>
          <div>
            <p className="text-[10px] text-muted-foreground">Meter EM-A101 · today</p>
            <p className="text-sm font-semibold tabular">4,587 kWh</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ content
const FEATURES = [
  {
    icon: Gauge,
    title: 'Meter readings, on the round',
    text: 'Staff walk the building and enter every meter in order on a phone. Readings lower than the last one are flagged before they reach a bill.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Your society’s billing rules',
    text: 'Charge heads, per-sq-ft rates, sinking fund, interest on late payment, GST and bill numbering are settings, not code. Every bill follows them.',
  },
  {
    icon: ReceiptText,
    title: 'Bills in your format',
    text: 'Generate a month’s bills in one run, in your society’s own layout, ready to print, download as PDF or share.',
  },
  {
    icon: BadgeIndianRupee,
    title: 'Collections without chasing',
    text: 'Residents pay online when your society turns payments on; the office records cash and cheques. Receipts and reminders go out automatically.',
  },
  {
    icon: Landmark,
    title: 'Books that balance',
    text: 'Bills and receipts post to a double-entry ledger. Invoices, expenses, vouchers, trial balance, P&L and balance sheet in the finance portal.',
  },
  {
    icon: MessagesSquare,
    title: 'Community and help desk',
    text: 'Notices, channels, amenity bookings and support tickets in the same app, so residents have one place for everything.',
  },
];

const STEPS = [
  { icon: Gauge, title: 'Read', text: 'Staff record meter readings on the round; unusual readings are flagged.' },
  { icon: FileSpreadsheet, title: 'Bill', text: 'One monthly run creates every bill with your charge heads, interest and GST.' },
  { icon: BadgeIndianRupee, title: 'Collect', text: 'Residents pay online or at the office; receipts and reminders are automatic.' },
  { icon: BookOpenCheck, title: 'Reconcile', text: 'Every bill and payment lands in the ledger, so reports are always current.' },
];

const PORTALS_INFO = [
  {
    icon: Building2,
    title: 'Administration',
    who: 'Chairman, secretary, manager',
    points: ['Property, units and residents', 'Meters and flagged readings', 'Modules, branding and integrations'],
  },
  {
    icon: Wrench,
    title: 'Operations',
    who: 'Office and field staff',
    points: ['Reading round on a phone', 'Collections and monthly run', 'Bookings, tickets and broadcasts'],
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Finance and accounts',
    who: 'Treasurer, accountant, auditor',
    points: ['Maintenance billing setup', 'Invoices, expenses and vouchers', 'Statements and ageing reports'],
  },
  {
    icon: UserRound,
    title: 'Resident',
    who: 'Owners and tenants',
    points: ['Bills, statement and usage', 'Pay online, get receipts', 'Bookings, community and help'],
  },
];

const FAQ = [
  {
    q: 'Can it follow our society’s existing bill format?',
    a: 'Yes. Charge heads, rates, interest, GST, bill numbering and the printed layout are all settings in the finance portal, so a society can be set up from its current Excel sheet or a sample bill.',
  },
  {
    q: 'Can one installation serve several societies?',
    a: 'Yes. Each society’s data is kept separate: nobody can see or change another society’s records, even with a guessed link.',
  },
  {
    q: 'Do residents need to install an app?',
    a: 'No. It works in any modern browser and can be added to the phone’s home screen like an app, with notifications.',
  },
  {
    q: 'What happens to a bill that was issued by mistake?',
    a: 'Issued bills, invoices and vouchers are cancelled with a reason, never erased, so the books always reconcile.',
  },
];

// ------------------------------------------------------------------ page
export function LandingPage() {
  const year = new Date().getFullYear();
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href="/" aria-label={`${site.name} home`}>
            <BrandMark />
          </Link>
          <nav aria-label="Sections" className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-md px-3 py-1.5 text-sm text-subtle transition-colors hover:bg-hover hover:text-foreground">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggleButton />
            <AuthCta />
          </div>
        </div>
      </header>

      <main id="main">
        {/* hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="absolute inset-0 -z-10 bg-dots [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
          <div aria-hidden className="absolute top-[-200px] left-1/2 -z-10 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
          <div className="mx-auto grid max-w-6xl items-center gap-16 px-4 pt-16 pb-24 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-24">
            <div className="animate-enter">
              <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-subtle shadow-card">
                <span className="size-1.5 rounded-full bg-primary" />
                Built for housing societies in India
              </span>
              <h1 className="mt-6 text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl lg:text-[56px]">
                From meter reading to{' '}
                <span className="bg-brand bg-clip-text text-transparent">paid bill</span>, in one calm flow.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-subtle sm:text-lg">
                {site.name} runs your society’s readings, maintenance billing, collections and accounts, with a portal for the office,
                the staff, the treasurer and every resident.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <AuthCta size="lg" label="Sign in to your society" arrow />
                <a
                  href="#how"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium shadow-[0_1px_2px_rgb(15_23_42/0.05)] transition-colors hover:bg-raised/60"
                >
                  See how it works
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-subtle">
                {['GST-ready bills', 'Online payments', 'Works on any phone'].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5">
                    <CircleCheck className="size-4 text-primary" strokeWidth={1.75} aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <HeroVisual />
          </div>
        </section>

        {/* features */}
        <section id="features" className="scroll-mt-20 border-t bg-sidebar py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-primary">Everything the office runs on</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">One system instead of five spreadsheets</h2>
              <p className="mt-4 text-subtle">Readings feed bills, bills feed collections, collections feed the books. Nothing is typed twice.</p>
            </div>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <li key={f.title} className="group rounded-2xl border bg-card p-6 shadow-card transition-[border-color,box-shadow] duration-200 hover:border-primary/30 hover:shadow-float">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary transition-transform duration-200 group-hover:scale-105" aria-hidden>
                    <f.icon className="size-5" strokeWidth={1.75} />
                  </span>
                  <h3 className="mt-5 text-base font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-subtle">{f.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* how it works */}
        <section id="how" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold text-primary">How it works</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Four steps, every month</h2>
            </div>
            <ol className="relative mt-14 grid gap-8 md:grid-cols-4">
              <span aria-hidden className="absolute top-6 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent md:block" />
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative flex flex-col items-center text-center">
                  <span className="relative flex size-12 items-center justify-center rounded-2xl border bg-card text-primary shadow-card" aria-hidden>
                    <s.icon className="size-5" strokeWidth={1.75} />
                    <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                      {i + 1}
                    </span>
                  </span>
                  <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
                  <p className="mt-1.5 max-w-[15rem] text-sm leading-6 text-subtle">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* portals */}
        <section id="portals" className="scroll-mt-20 border-t bg-sidebar py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-primary">A portal for every role</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Everyone signs in at one place</h2>
              <p className="mt-4 text-subtle">{site.name} opens the right portal for each person, and shows only what their role allows.</p>
            </div>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PORTALS_INFO.map((p) => (
                <li key={p.title} className="flex flex-col rounded-2xl border bg-card p-6 shadow-card">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-brand-deep text-white" aria-hidden>
                    <p.icon className="size-5" strokeWidth={1.75} />
                  </span>
                  <h3 className="mt-5 text-base font-semibold">{p.title}</h3>
                  <p className="text-[13px] text-muted-foreground">{p.who}</p>
                  <ul className="mt-4 flex flex-col gap-2 text-sm text-subtle">
                    {p.points.map((pt) => (
                      <li key={pt} className="flex gap-2">
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* trust */}
        <section className="py-20">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 sm:px-6 md:grid-cols-3">
            {[
              { icon: ShieldCheck, title: 'Your society only', text: 'Each society’s records are isolated. Residents see only their own flat.' },
              { icon: LockKeyhole, title: 'Locked against guessing', text: 'After repeated wrong passwords an account pauses for 15 minutes.' },
              { icon: Smartphone, title: 'Made for phones', text: 'Add it to the home screen; get notices and payment reminders as alerts.' },
            ].map((t) => (
              <div key={t.title} className="flex gap-4 rounded-2xl border bg-card p-6 shadow-card">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary" aria-hidden>
                  <t.icon className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="text-base font-semibold">{t.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-subtle">{t.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="scroll-mt-20 border-t bg-sidebar py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">Questions societies ask</h2>
            <div className="mt-10 flex flex-col gap-3">
              {FAQ.map((f) => (
                <details key={f.q} className="group rounded-xl border bg-card px-5 py-4 shadow-card [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium">
                    {f.q}
                    <span aria-hidden className="text-xl leading-none text-muted-foreground transition-transform duration-200 group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-6 text-subtle">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* call to action */}
        <section className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl bg-brand-deep px-6 py-14 text-center text-white sm:px-12">
              <div aria-hidden className="absolute inset-0 bg-dots opacity-20" />
              <div className="relative">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-white/15" aria-hidden>
                  <CalendarCheck className="size-6" strokeWidth={1.75} />
                </span>
                <h2 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">This month’s bills, done by lunch</h2>
                <p className="mx-auto mt-3 max-w-xl text-white/90">Sign in with the account your society office gave you. Forgot it? The office can reset it.</p>
                <div className="mt-8 flex justify-center">
                  <Link
                    href="/login"
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-[#0f4f4a] shadow-float transition-transform hover:-translate-y-0.5"
                  >
                    Sign in <ArrowRight className="size-4" strokeWidth={2} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-[13px] text-muted-foreground sm:flex-row sm:px-6">
          <span className="flex items-center gap-2.5">
            <BrandGlyph />
            <span>
              © {year} {site.company}. {site.tagline}.
            </span>
          </span>
          <nav aria-label="Footer" className="flex items-center gap-4">
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
            <a href="#faq" className="hover:text-foreground">
              FAQ
            </a>
            <Link href="/login" className="inline-flex items-center gap-1 hover:text-foreground">
              <ClipboardList className="size-3.5" strokeWidth={1.75} aria-hidden /> Sign in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
