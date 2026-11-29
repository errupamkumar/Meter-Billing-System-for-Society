'use client';

/**
 * Authenticated application frame shared by the admin, staff and resident portals:
 * sidebar navigation (feature- and role-aware), top bar, notification bell, user menu,
 * live notification stream and a client-side portal guard.
 */
import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BellPlus, Ellipsis, LogOut, Menu, Moon, Search, Sun } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { site } from '@/config/site';
import { isActive, mobileTabItems, NOTIFICATIONS_HREF, PORTALS, visibleGroups, type NavGroup, type NavItem } from '@/config/navigation';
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
} from '@/components/ui/menu';
import { useFeatures } from '@/features/society/api';
import { useFinanceMe } from '@/features/finance/api';
import { useNotificationStream, usePush } from '@/features/notifications/live';
import { BrandMark } from './brand';
import { CommandPalette, useCommandPaletteShortcut } from './command-palette';
import { NotificationBell } from './notification-bell';
import { useTheme } from './theme';

function SidebarNav({ groups, home, onNavigate }: { groups: NavGroup[]; home: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-6 px-3 pb-6">
      {groups.map((group, gi) => (
        <div key={group.label ?? gi} className="flex flex-col gap-0.5">
          {group.label && <p className="mb-2 px-2.5 text-xs text-muted-foreground">{group.label}</p>}
          {group.items.map((item) => {
            const active = isActive(pathname, item.href, home);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors duration-150',
                  active
                    ? 'bg-selected font-medium text-foreground shadow-[inset_0_0_0_1px_var(--border)]'
                    : 'text-subtle hover:bg-hover hover:text-foreground',
                )}
              >
                <Icon className={cn('size-4 shrink-0', active ? 'text-foreground' : 'text-muted-foreground')} strokeWidth={1.5} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function SidebarBody({ role, groups, onNavigate }: { role: PortalRole; groups: NavGroup[]; onNavigate?: () => void }) {
  const portal = PORTALS[role];
  return (
    <>
      <div className="flex h-14 shrink-0 items-center px-5">
        <Link href={portal.home} onClick={onNavigate} className="rounded-md">
          <BrandMark />
        </Link>
      </div>
      <p className="px-5 pb-4 text-xs text-muted-foreground">{portal.title}</p>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <SidebarNav groups={groups} home={portal.home} onNavigate={onNavigate} />
      </div>
      <p className="shrink-0 border-t px-5 py-3 text-[11px] text-muted-foreground">
        © {new Date().getFullYear()} {site.company}
      </p>
    </>
  );
}

function useSignOut() {
  const router = useRouter();
  const qc = useQueryClient();
  return () => {
    clearSession();
    qc.clear();
    router.replace('/');
  };
}

/** Bottom tab bar on phones (residents and field staff): the main destinations stay one tap away. */
function MobileTabBar({ items, home, onMore }: { items: NavItem[]; home: string; onMore: () => void }) {
  const pathname = usePathname();
  if (!items.length) return null;
  return (
    <nav
      aria-label="Quick"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-[2px] lg:hidden"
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
                <Icon className="size-5" strokeWidth={1.5} />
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
            <Ellipsis className="size-5" strokeWidth={1.5} />
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}

function UserMenu({ name, email, accountRole }: { name: string; email: string; accountRole: string | null }) {
  const { theme, setTheme } = useTheme();
  const signOut = useSignOut();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-md py-1 pr-1.5 pl-1 transition-colors hover:bg-hover"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-raised text-[11px] font-medium text-subtle ring-1 ring-border">
            {initials(name, email)}
          </span>
          <span className="hidden max-w-40 truncate text-[13px] text-foreground md:block">{name || email}</span>
          <span className="sr-only">account menu</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60">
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

export function AppShell({ role, children }: { role: PortalRole; children: React.ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const { theme, setTheme } = useTheme();
  const signOut = useSignOut();
  useCommandPaletteShortcut(setPaletteOpen);
  const authorized = !!session && canEnterPortal(session.role, role);

  // Portal guard: send signed-out users to sign in, and users to their own portal.
  React.useEffect(() => {
    if (session === undefined) return; // not hydrated yet
    if (session === null) router.replace('/');
    else if (!canEnterPortal(session.role, role)) router.replace(PORTAL_HOME[session.role]);
  }, [session, role, router]);

  const { data: features } = useFeatures(authorized);
  // The finance portal shows what the user's finance permissions and the society's finance modules allow.
  const financeMe = useFinanceMe(authorized && role === 'finance');
  useNotificationStream(authorized);
  const push = usePush(authorized);

  if (!authorized) {
    return (
      <div className="flex min-h-dvh items-center justify-center" aria-busy="true">
        <span className="text-[13px] text-muted-foreground">Loading…</span>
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

  return (
    <div className="min-h-dvh bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>

      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r bg-background lg:flex">
        <SidebarBody role={role} groups={groups} />
      </aside>

      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent aria-describedby={undefined}>
          <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
          <SidebarBody role={role} groups={groups} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Dialog>

      <div className="lg:pl-[248px]">
        <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur-[2px] sm:px-6 lg:px-8">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
            <Menu strokeWidth={1.5} />
          </Button>
          <div className="lg:hidden">
            <BrandMark />
          </div>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden h-9 w-72 items-center gap-2 rounded-md border bg-card px-3 text-[13px] text-muted-foreground transition-colors duration-150 hover:bg-hover lg:flex"
          >
            <Search className="size-4" strokeWidth={1.5} />
            <span>Search or jump to…</span>
            <kbd className="ml-auto rounded border px-1.5 font-mono text-[11px]">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Search" onClick={() => setPaletteOpen(true)}>
              <Search strokeWidth={1.5} />
            </Button>
            {push.supported && push.permission === 'default' && (
              <Button variant="ghost" size="sm" onClick={() => void push.enable()} className="hidden sm:inline-flex">
                <BellPlus strokeWidth={1.5} />
                Enable alerts
              </Button>
            )}
            {role !== 'finance' && (features?.NOTIFICATIONS ?? true) && <NotificationBell viewAllHref={NOTIFICATIONS_HREF[role]} />}
            <UserMenu name={session.name} email={session.email} accountRole={session.accountRole} />
          </div>
        </header>
        <main id="main" className={cn('mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8', tabs.length > 0 && 'pb-24 lg:pb-8')}>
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
        onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        onSignOut={signOut}
      />
    </div>
  );
}
