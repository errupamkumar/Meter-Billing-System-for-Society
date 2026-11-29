'use client';

/**
 * Ctrl/⌘ + K command palette: jump to any page of the portal, run a quick action, or (admins)
 * open a resident by name. Fully keyboard-operable (arrows, Enter, Escape) with combobox ARIA.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { CornerDownLeft, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { filterCommands, type CommandItem } from '@/lib/commands';
import { keys } from '@/lib/query';
import type { NavGroup } from '@/config/navigation';
import type { PortalRole } from '@/lib/auth/session';
import { residentsApi } from '@/features/people/api';

/** Quick actions per portal; each is shown only if its page is visible to the user. */
const ACTIONS: Record<PortalRole, { label: string; href: string; keywords?: string[] }[]> = {
  admin: [
    { label: 'Record a payment', href: '/finance/maintenance/collections', keywords: ['cash', 'cheque', 'receipt', 'dues'] },
    { label: 'Send a notification', href: '/admin/notifications', keywords: ['notice', 'announce'] },
    { label: 'Add a unit', href: '/admin/units', keywords: ['flat', 'apartment'] },
    { label: 'Review flagged readings', href: '/admin/readings?flagged=true', keywords: ['meter', 'lower'] },
  ],
  staff: [
    { label: 'Start a reading round', href: '/staff/reading-round', keywords: ['meter', 'kwh'] },
    { label: 'Record a payment', href: '/staff/collections', keywords: ['cash', 'cheque', 'receipt', 'dues'] },
    { label: 'Generate bills', href: '/staff/generate-bills', keywords: ['invoice'] },
    { label: 'Send a broadcast', href: '/staff/broadcast', keywords: ['notice', 'announce'] },
  ],
  finance: [
    { label: 'New invoice', href: '/finance/invoices/new', keywords: ['bill', 'sale', 'raise'] },
    { label: 'Record an expense', href: '/finance/expenses', keywords: ['purchase', 'vendor', 'spend'] },
    { label: 'New journal voucher', href: '/finance/vouchers', keywords: ['entry', 'contra', 'receipt', 'payment'] },
    { label: 'Profit and loss', href: '/finance/reports', keywords: ['p&l', 'income', 'statement'] },
    { label: 'Balance sheet', href: '/finance/reports?tab=balance-sheet', keywords: ['assets', 'liabilities'] },
  ],
  resident: [
    { label: 'Pay my bill', href: '/user/payment', keywords: ['upi', 'card', 'dues', 'maintenance'] },
    { label: 'Book an amenity', href: '/user/bookings', keywords: ['clubhouse', 'gym', 'hall'] },
    { label: 'Raise a help request', href: '/user/support', keywords: ['complaint', 'ticket', 'repair'] },
    { label: 'Download my statement', href: '/user/ledger', keywords: ['ledger', 'balance'] },
  ],
};

export function useCommandPaletteShortcut(setOpen: React.Dispatch<React.SetStateAction<boolean>>) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);
}

export function CommandPalette({
  open,
  onOpenChange,
  role,
  groups,
  theme,
  onToggleTheme,
  onSignOut,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: PortalRole;
  groups: NavGroup[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignOut: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState('');
  const [active, setActive] = React.useState(0);
  const listId = React.useId();

  const residents = useQuery({
    queryKey: keys.residents.all,
    queryFn: residentsApi.list,
    enabled: open && role === 'admin',
    staleTime: 60_000,
  });

  const visibleHrefs = new Set(groups.flatMap((g) => g.items.map((i) => i.href)));
  const items: CommandItem[] = [
    ...ACTIONS[role]
      .filter((a) => {
        const path = a.href.split('?')[0];
        return [...visibleHrefs].some((h) => path === h || path.startsWith(`${h}/`));
      })
      .map((a) => ({ id: `action:${a.label}`, label: a.label, group: 'Actions' as const, href: a.href, keywords: a.keywords })),
    ...groups.flatMap((g) =>
      g.items.map((i) => ({ id: `page:${i.href}`, label: i.label, group: 'Pages' as const, hint: g.label, href: i.href })),
    ),
    ...(residents.data ?? []).map((r) => ({
      id: `person:${r.userId}`,
      label: r.name,
      group: 'People' as const,
      hint: [r.unitNumber, r.email].filter(Boolean).join(' · '),
      href: `/admin/residents/${r.userId}`,
      keywords: [r.buildingName ?? '', r.complexName ?? ''],
    })),
    { id: 'pref:theme', label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', group: 'Preferences', run: onToggleTheme, keywords: ['mode', 'appearance'] },
    { id: 'pref:signout', label: 'Sign out', group: 'Preferences', run: onSignOut, keywords: ['log out', 'logout'] },
  ];
  const results = filterCommands(items, query);
  const current = Math.min(active, Math.max(results.length - 1, 0));

  const close = () => {
    onOpenChange(false);
    setQuery('');
    setActive(0);
  };
  const choose = (item: CommandItem | undefined) => {
    if (!item) return;
    close();
    if (item.run) item.run();
    else if (item.href) router.push(item.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((current + 1) % Math.max(results.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((current - 1 + results.length) % Math.max(results.length, 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(results[current]);
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => (o ? onOpenChange(true) : close())}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed top-[12vh] left-1/2 z-50 flex max-h-[70vh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-col overflow-hidden rounded-xl border bg-card shadow-float outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98]"
        >
          <DialogPrimitive.Title className="sr-only">Search and commands</DialogPrimitive.Title>
          <div className="flex items-center gap-3 border-b px-4">
            <Search className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
            <input
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={results[current] ? `${listId}-${current}` : undefined}
              aria-label="Search pages, actions and people"
              placeholder={role === 'admin' ? 'Search pages, actions and residents' : 'Search pages and actions'}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="hidden rounded border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline">Esc</kbd>
          </div>
          <ul id={listId} role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto p-2">
            {results.length === 0 && (
              <li className="px-3 py-8 text-center text-[13px] text-muted-foreground" role="presentation">
                Nothing matches “{query}”. Try a page name, such as “bills” or “meters”.
              </li>
            )}
            {results.map((item, i) => {
              const heading = i === 0 || results[i - 1].group !== item.group ? item.group : null;
              return (
                <React.Fragment key={item.id}>
                  {heading && (
                    <li role="presentation" className="px-3 pt-2 pb-1 text-xs text-muted-foreground">
                      {heading}
                    </li>
                  )}
                  <li
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === current}
                    onMouseMove={() => setActive(i)}
                    onClick={() => choose(item)}
                    className={cn(
                      'flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm',
                      i === current ? 'bg-selected text-foreground' : 'text-subtle',
                    )}
                  >
                    <span className="truncate">{item.label}</span>
                    <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                      {item.hint && <span className="max-w-48 truncate">{item.hint}</span>}
                      {i === current && <CornerDownLeft className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
                    </span>
                  </li>
                </React.Fragment>
              );
            })}
          </ul>
          <div className="flex items-center gap-4 border-t px-4 py-2 text-[11px] text-muted-foreground">
            <span>
              <kbd className="font-mono">↑ ↓</kbd> to move
            </span>
            <span>
              <kbd className="font-mono">Enter</kbd> to open
            </span>
            <span className="ml-auto">
              <kbd className="font-mono">Ctrl K</kbd> anywhere
            </span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
