'use client';

/**
 * Authenticated application frame shared by the admin, staff, finance and resident portals, laid
 * out like a modern dashboard template:
 *   - sidebar: portal switcher card, grouped navigation, user card; collapsible to an icon rail on
 *     desktop (remembered per browser), a slide-in sheet on phones
 *   - top bar: breadcrumbs, search / command palette, theme toggle, alerts, notifications
 *   - bottom tab bar on phones, live notification stream and a client-side portal guard
 */
import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BellPlus,
  Check,
  ChevronRight,
  ChevronsUpDown,
  Ellipsis,
  EllipsisVertical,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
} from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { site } from '@/config/site';
import {
  breadcrumbs,
  isActive,
  mobileTabItems,
  NOTIFICATIONS_HREF,
  PORTALS,
  visibleGroups,
  type NavGroup,
  type NavItem,
} from '@/config/navigation';
import { canEnterPortal, clearSession, PORTAL_HOME, useSession, type PortalRole } from '@/lib/auth/session';
import { initials } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Dialog, SheetContent } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
} from '@/components/ui/menu';
import { useFeatures } from '@/features/society/api';
import { useFinanceMe } from '@/features/finance/api';
import { useNotificationStream, usePush } from '@/features/notifications/live';
import { BrandGlyph } from './brand';
import { CommandPalette, useCommandPaletteShortcut } from './command-palette';
import { NotificationBell } from './notification-bell';
import { useTheme } from './theme';

const PORTAL_ORDER: PortalRole[] = ['admin', 'finance', 'staff', 'resident'];
const SIDEBAR_KEY = 'mm-sidebar';

/** Desktop sidebar collapsed to an icon rail; remembered in this browser. */
function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = React.useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(SIDEBAR_KEY) === 'collapsed';
    } catch {
      return false;
    }
  });
  const toggle = React.useCallback(() => {
    setCollapsed((c) => {
      try {
        window.localStorage.setItem(SIDEBAR_KEY, c ? 'expanded' : 'collapsed');
      } catch {
        // storage unavailable (private mode): the choice lasts for this page only
      }
      return !c;
    });
  }, []);
  return [collapsed, toggle] as const;
}

function useSignOut() {
  const router = useRouter();
  const qc = useQueryClient();
  return () => {
    clearSession();
    qc.clear();
    router.replace('/login');
  };
}

// ---------------------------------------------------------------- sidebar pieces
function SidebarNav({
  groups,
  home,
  collapsed,
  onNavigate,
}: {
  groups: NavGroup[];
  home: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={cn('flex flex-col gap-5 pb-6', collapsed ? 'px-3' : 'px-3')}>
      {groups.map((group, gi) => (
        <div key={group.label ?? gi} className="flex flex-col gap-0.5">
          {group.label &&
            (collapsed ? (
              gi > 0 && <div aria-hidden className="mx-2 mb-2 h-px bg-border" />
            ) : (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{group.label}</p>
            ))}
          {group.items.map((item) => {
            const active = isActive(pathname, item.href, home);
            const Icon = item.icon;
            const link = (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={cn(
                  'group/nav relative flex h-9 items-center gap-2.5 rounded-lg text-sm transition-colors duration-150',
                  collapsed ? 'justify-center px-0' : 'px-2.5',
                  active ? 'bg-selected font-medium text-foreground' : 'text-subtle hover:bg-hover hover:text-foreground',
                )}
              >
                {active && !collapsed && <span aria-hidden className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-primary" />}
                <Icon
                  className={cn('size-[18px] shrink-0', active ? 'text-primary' : 'text-muted-foreground group-hover/nav:text-foreground')}
                  strokeWidth={1.75}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
            return collapsed ? (
              <Tooltip key={item.href} label={item.label} side="right">
                {link}
              </Tooltip>
            ) : (
              link
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** Top-of-sidebar card: product, current portal and, for people with more than one, a switcher. */
function PortalSwitcher({ role, sessionRole, collapsed }: { role: PortalRole; sessionRole: PortalRole; collapsed?: boolean }) {
  const portal = PORTALS[role];
  const enterable = PORTAL_ORDER.filter((p) => canEnterPortal(sessionRole, p));
  // The accessible name is the visible text (WCAG 2.5.3 label in name); screen-reader-only text
  // supplies it when the rail is collapsed and adds the action for the switcher.
  const card = (switchable: boolean) => (
    <>
      <BrandGlyph />
      {collapsed ? (
        <span className="sr-only">
          {site.name} {portal.title}
        </span>
      ) : (
        <>
          <span className="flex min-w-0 flex-1 flex-col text-left">
            <span className="truncate text-sm font-semibold text-foreground">{site.name}</span>
            <span className="truncate text-xs text-muted-foreground">{portal.title}</span>
          </span>
          {switchable && <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />}
        </>
      )}
      {switchable && <span className="sr-only">, switch portal</span>}
    </>
  );
  const cardClass = cn(
    'flex w-full items-center gap-2.5 rounded-xl border bg-card p-2 shadow-card transition-colors duration-150 hover:bg-hover',
    collapsed && 'justify-center border-transparent bg-transparent p-1 shadow-none',
  );
  if (enterable.length <= 1) {
    return (
      <Link href={portal.home} className={cardClass}>
        {card(false)}
      </Link>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={cardClass}>
          {card(true)}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel>Switch portal</DropdownMenuLabel>
        {enterable.map((p) => (
          <DropdownMenuItem key={p} asChild>
            <Link href={PORTALS[p].home}>
              <span className="flex-1">{PORTALS[p].title}</span>
              {p === role && <Check className="text-primary!" />}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserCard({ name, email, accountRole, collapsed }: { name: string; email: string; accountRole: string | null; collapsed?: boolean }) {
  const { theme, setTheme } = useTheme();
  const signOut = useSignOut();
  const avatar = (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
      {initials(name, email)}
    </span>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition-colors duration-150 hover:bg-hover',
            collapsed && 'justify-center p-1',
          )}
        >
          {avatar}
          {!collapsed && (
            <>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[13px] font-medium text-foreground">{name || 'Signed in'}</span>
                <span className="truncate text-xs text-muted-foreground">{email}</span>
              </span>
              <EllipsisVertical className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            </>
          )}
          <span className="sr-only">account menu</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-60">
        <DropdownMenuLabel className="flex flex-col gap-0.5 py-2">
          <span className="truncate text-sm text-foreground">{name || 'Signed in'}</span>
          <span className="truncate text-xs">{email}</span>
          {accountRole && <span className="text-xs">{accountRole.replace(/_/g, ' ').toLowerCase()}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Sun strokeWidth={1.5} /> : <Moon strokeWidth={1.5} />}
          {theme === 'dark' ? 'Light theme' : 'Dark theme'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut}>
          <LogOut strokeWidth={1.5} />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SidebarBody({
  role,
  sessionRole,
  groups,
  user,
  collapsed,
  onToggleCollapsed,
  onNavigate,
}: {
  role: PortalRole;
  sessionRole: PortalRole;
  groups: NavGroup[];
  user: { name: string; email: string; accountRole: string | null };
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
}) {
  const portal = PORTALS[role];
  return (
    <>
      <div className={cn('flex shrink-0 items-center gap-1 p-3', collapsed && 'flex-col')}>
        <div className="min-w-0 flex-1">
          <PortalSwitcher role={role} sessionRole={sessionRole} collapsed={collapsed} />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pt-1">
        <SidebarNav groups={groups} home={portal.home} collapsed={collapsed} onNavigate={onNavigate} />
      </div>
      <div className="shrink-0 border-t p-2">
        {onToggleCollapsed && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn('mb-1 w-full', collapsed ? 'justify-center px-0' : 'justify-start')}
          >
            {collapsed ? <PanelLeftOpen strokeWidth={1.75} /> : <PanelLeftClose strokeWidth={1.75} />}
            {!collapsed && 'Collapse'}
          </Button>
        )}
        <UserCard {...user} collapsed={collapsed} />
      </div>
    </>
  );
}

// ---------------------------------------------------------------- top bar pieces
function Breadcrumbs({ role, groups }: { role: PortalRole; groups: NavGroup[] }) {
  const pathname = usePathname();
  const trail = breadcrumbs(PORTALS[role], groups, pathname);
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
      <ol className="flex min-w-0 items-center gap-1.5 text-[13px]">
        {trail.map((c, i) => {
          const last = i === trail.length - 1;
          return (
            <li key={`${c.label}-${i}`} className="flex min-w-0 items-center gap-1.5">
              {i > 0 && <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />}
              {last ? (
                <span aria-current="page" className="truncate font-medium text-foreground">
                  {c.label}
                </span>
              ) : c.href ? (
                <Link href={c.href} className="truncate text-subtle transition-colors hover:text-foreground">
                  {c.label}
                </Link>
              ) : (
                <span className="truncate text-subtle">{c.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Bottom tab bar on phones (residents and field staff): the main destinations stay one tap away. */
function MobileTabBar({ items, home, onMore }: { items: NavItem[]; home: string; onMore: () => void }) {
  const pathname = usePathname();
  if (!items.length) return null;
  return (
    <nav
      aria-label="Quick"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${items.length + 1}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const active = isActive(pathname, item.href, home);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-14 flex-col items-center justify-center gap-1 text-[11px] transition-colors duration-150',
                  active ? 'font-medium text-primary' : 'text-subtle hover:text-foreground',
                )}
              >
                <span className={cn('flex h-6 w-12 items-center justify-center rounded-full transition-colors', active && 'bg-primary-soft')}>
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <span className="max-w-full truncate px-1">{item.label}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={onMore}
            className="flex h-14 w-full flex-col items-center justify-center gap-1 text-[11px] text-subtle transition-colors duration-150 hover:text-foreground"
          >
            <span className="flex h-6 w-12 items-center justify-center">
              <Ellipsis className="size-5" strokeWidth={1.75} />
            </span>
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}

export function AppShell({ role, children }: { role: PortalRole; children: React.ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [collapsed, toggleCollapsed] = useSidebarCollapsed();
  const { theme, setTheme } = useTheme();
  const signOut = useSignOut();
  useCommandPaletteShortcut(setPaletteOpen);
  const authorized = !!session && canEnterPortal(session.role, role);

  // Portal guard: send signed-out users to sign in, and users to their own portal.
  React.useEffect(() => {
    if (session === undefined) return; // not hydrated yet
    if (session === null) router.replace('/login');
    else if (!canEnterPortal(session.role, role)) router.replace(PORTAL_HOME[session.role]);
  }, [session, role, router]);

  // Entering a portal (e.g. right after signing in on a phone) starts at the top, not at the
  // scroll position the sign-in form was left at.
  React.useEffect(() => {
    if (authorized) window.scrollTo(0, 0);
  }, [authorized]);

  const { data: features } = useFeatures(authorized);
  // The finance portal shows what the user's finance permissions and the society's finance modules allow.
  const financeMe = useFinanceMe(authorized && role === 'finance');
  useNotificationStream(authorized);
  const push = usePush(authorized);

  if (!authorized) {
    return (
      <div className="flex min-h-dvh items-center justify-center" aria-busy="true">
        <span className="flex items-center gap-3 text-[13px] text-muted-foreground">
          <BrandGlyph className="animate-pulse" />
          Loading…
        </span>
      </div>
    );
  }

  const financeFilter =
    role === 'finance'
      ? (item: NavItem) => {
          const perms = item.billing ? (financeMe.data?.billingPermissions ?? []) : (financeMe.data?.permissions ?? []);
          const needed = item.permission === undefined ? [] : Array.isArray(item.permission) ? item.permission : [item.permission];
          const permitted = needed.length === 0 || needed.some((p) => (perms as string[]).includes(p));
          const moduleOn = !item.financeModule || financeMe.data?.modules?.[item.financeModule] !== false;
          return permitted && moduleOn;
        }
      : undefined;
  const groups = visibleGroups(PORTALS[role], features, session.accountRole, financeFilter);
  const tabs = mobileTabItems(PORTALS[role], groups);
  const user = { name: session.name, email: session.email, accountRole: session.accountRole };
  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  return (
    <div className="min-h-dvh bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>

      <aside
        className={cn(
          'no-print fixed inset-y-0 left-0 z-30 hidden flex-col border-r bg-sidebar transition-[width] duration-200 ease-[var(--ease-soft)] lg:flex',
          collapsed ? 'w-[76px]' : 'w-[264px]',
        )}
      >
        <SidebarBody role={role} sessionRole={session.role} groups={groups} user={user} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      </aside>

      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent aria-describedby={undefined} className="bg-sidebar">
          <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
          <SidebarBody role={role} sessionRole={session.role} groups={groups} user={user} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Dialog>

      <div className={cn('transition-[padding] duration-200 ease-[var(--ease-soft)]', collapsed ? 'lg:pl-[76px]' : 'lg:pl-[264px]')}>
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
            <Menu strokeWidth={1.75} />
          </Button>
          <Link href={PORTALS[role].home} className="flex items-center gap-2 md:hidden" aria-label={`${site.name} home`}>
            <BrandGlyph />
            <span className="text-[15px] font-semibold">{site.name}</span>
          </Link>
          <Breadcrumbs role={role} groups={groups} />
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden h-9 w-64 items-center gap-2 rounded-lg border bg-card px-3 text-[13px] text-muted-foreground shadow-[0_1px_2px_rgb(15_23_42/0.04)] transition-colors duration-150 hover:border-foreground/25 xl:flex"
            >
              <Search className="size-4" strokeWidth={1.75} />
              <span>Search or jump to…</span>
              <kbd className="ml-auto rounded-md border bg-raised px-1.5 font-mono text-[11px]">Ctrl K</kbd>
            </button>
            <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Search" onClick={() => setPaletteOpen(true)}>
              <Search strokeWidth={1.75} />
            </Button>
            {push.supported && push.permission === 'default' && (
              <Button variant="secondary" size="sm" onClick={() => void push.enable()} className="hidden sm:inline-flex">
                <BellPlus strokeWidth={1.75} />
                Enable alerts
              </Button>
            )}
            <Button variant="ghost" size="icon" aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={toggleTheme}>
              {theme === 'dark' ? <Sun strokeWidth={1.75} /> : <Moon strokeWidth={1.75} />}
            </Button>
            {role !== 'finance' && (features?.NOTIFICATIONS ?? true) && <NotificationBell viewAllHref={NOTIFICATIONS_HREF[role]} />}
          </div>
        </header>
        <main id="main" className={cn('mx-auto w-full max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8', tabs.length > 0 && 'pb-24 lg:pb-8')}>
          {children}
        </main>
      </div>

      <MobileTabBar items={tabs} home={PORTALS[role].home} onMore={() => setMobileOpen(true)} />
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        role={role}
        groups={groups}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignOut={signOut}
      />
    </div>
  );
}
