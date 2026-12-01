/**
 * Portal navigation registry. To add a page to a portal: create the route under src/app/<portal>/,
 * then add one entry here. `feature` hides the item when the society disables that module;
 * `accountRoles` restricts it to specific account roles (e.g. the platform super-admin).
 */
import {
  ArrowLeft,
  BookOpen,
  BookUser,
  CalendarRange,
  Contact,
  FileChartColumn,
  HandCoins,
  NotebookPen,
  ReceiptIndianRupee,
  Scale,
  Settings2,
  Building,
  BuildingComplex,
  CalendarCheck,
  CalendarCog,
  ChartColumn,
  CreditCard,
  FileText,
  Gauge,
  Globe,
  House,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  Megaphone,
  MessagesSquare,
  PencilLine,
  Plug,
  Receipt,
  Route,
  Settings,
  SlidersHorizontal,
  UserRound,
  Users,
  Wallet,
  Bell,
  type LucideIcon,
} from 'lucide-react';
import type { PortalRole } from '@/lib/auth/session';
import type { FeatureKey } from '@/types/api';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  feature?: FeatureKey;
  accountRoles?: string[];
  /** Finance portal: shown only with this permission (any of, when an array). */
  permission?: string | string[];
  /** Finance portal: shown only while this finance module is on. */
  financeModule?: 'invoicing' | 'expenses' | 'accounting' | 'reports';
  /** Finance portal: a maintenance-billing page, checked against billing permissions (work with accounting off). */
  billing?: boolean;
}

/** Extra visibility rule for portals with their own permissions (the finance portal). */
export type NavPredicate = (item: NavItem) => boolean;

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export interface PortalConfig {
  role: PortalRole;
  title: string;
  home: string;
  basePath: string;
  groups: NavGroup[];
  /** Up to four destinations shown in the bottom tab bar on phones (a "More" tab opens the full menu). */
  mobileTabs?: string[];
}

export const PORTALS: Record<PortalRole, PortalConfig> = {
  admin: {
    role: 'admin',
    title: 'Administration',
    home: '/admin/dashboard',
    basePath: '/admin',
    groups: [
      { items: [{ href: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard }] },
      {
        label: 'Property',
        items: [
          { href: '/admin/companies', label: 'Companies', icon: Landmark },
          { href: '/admin/complexes', label: 'Complexes', icon: BuildingComplex },
          { href: '/admin/buildings', label: 'Buildings', icon: Building },
          { href: '/admin/units', label: 'Units', icon: House },
          { href: '/admin/meters', label: 'Meters', icon: Gauge },
          { href: '/admin/readings', label: 'Readings', icon: ListChecks },
        ],
      },
      {
        label: 'People',
        items: [
          { href: '/admin/users', label: 'User accounts', icon: Users },
          { href: '/admin/residents', label: 'Residents', icon: UserRound },
        ],
      },
      {
        label: 'Finance',
        items: [
          // Billing, collections and accounts are in the finance portal; this is the single entry point.
          { href: '/finance/maintenance/collections', label: 'Billing and collections', icon: Wallet, feature: 'BILLING' },
          { href: '/finance/dashboard', label: 'Finance and accounts', icon: Scale, feature: 'ACCOUNTING' },
        ],
      },
      {
        label: 'Engagement',
        items: [
          { href: '/admin/notifications', label: 'Notifications', icon: Bell },
          { href: '/admin/support', label: 'Support tickets', icon: LifeBuoy, feature: 'SUPPORT' },
        ],
      },
      {
        label: 'Configuration',
        items: [
          { href: '/admin/society-config', label: 'Society', icon: SlidersHorizontal },
          { href: '/admin/api-integration', label: 'Integrations', icon: Plug },
          { href: '/admin/societies', label: 'Societies', icon: Globe, accountRoles: ['SUPER_ADMIN'] },
        ],
      },
    ],
  },
  staff: {
    role: 'staff',
    title: 'Operations',
    home: '/staff/dashboard',
    basePath: '/staff',
    mobileTabs: ['/staff/dashboard', '/staff/reading-round', '/staff/collections', '/staff/bookings'],
    groups: [
      { items: [{ href: '/staff/dashboard', label: 'Overview', icon: LayoutDashboard }] },
      {
        label: 'Readings',
        items: [
          { href: '/staff/reading-round', label: 'Reading round', icon: Route, feature: 'METER_READINGS' },
          { href: '/staff/enter-reading', label: 'Enter reading', icon: PencilLine, feature: 'METER_READINGS' },
          { href: '/staff/view-readings', label: 'Readings', icon: ListChecks, feature: 'METER_READINGS' },
        ],
      },
      {
        label: 'Billing',
        items: [
          { href: '/staff/collections', label: 'Collections', icon: Wallet, feature: 'BILLING' },
          { href: '/staff/generate-bills', label: 'Generate bills', icon: FileText, feature: 'BILLING' },
          { href: '/staff/monthly-bill-generation', label: 'Monthly run', icon: CalendarCog, feature: 'BILLING' },
        ],
      },
      {
        label: 'Residents',
        items: [
          { href: '/staff/bookings', label: 'Bookings', icon: CalendarCheck, feature: 'BOOKINGS' },
          { href: '/staff/support', label: 'Support tickets', icon: LifeBuoy, feature: 'SUPPORT' },
          { href: '/staff/broadcast', label: 'Broadcast', icon: Megaphone, feature: 'NOTIFICATIONS' },
          { href: '/staff/notifications', label: 'Notifications', icon: Bell, feature: 'NOTIFICATIONS' },
        ],
      },
    ],
  },
  resident: {
    role: 'resident',
    title: 'Resident',
    home: '/user/dashboard',
    basePath: '/user',
    mobileTabs: ['/user/dashboard', '/user/bills', '/user/payment', '/user/bookings'],
    groups: [
      { items: [{ href: '/user/dashboard', label: 'Overview', icon: LayoutDashboard }] },
      {
        label: 'My account',
        items: [
          { href: '/user/bills', label: 'Bills', icon: FileText, feature: 'BILLING' },
          { href: '/user/payment', label: 'Pay', icon: CreditCard, feature: 'PAYMENTS' },
          { href: '/user/ledger', label: 'Statement', icon: BookUser, feature: 'BILLING' },
          { href: '/user/history', label: 'Usage', icon: ChartColumn, feature: 'METER_READINGS' },
        ],
      },
      {
        label: 'Society',
        items: [
          { href: '/user/bookings', label: 'Amenities', icon: CalendarCheck, feature: 'BOOKINGS' },
          { href: '/user/community', label: 'Community', icon: MessagesSquare, feature: 'SOCIAL' },
          { href: '/user/support', label: 'Help', icon: LifeBuoy, feature: 'SUPPORT' },
          { href: '/user/notifications', label: 'Notifications', icon: Bell, feature: 'NOTIFICATIONS' },
        ],
      },
    ],
  },
  finance: {
    role: 'finance',
    title: 'Finance and accounts',
    home: '/finance/dashboard',
    basePath: '/finance',
    mobileTabs: ['/finance/dashboard', '/finance/invoices', '/finance/expenses', '/finance/reports'],
    groups: [
      { items: [{ href: '/finance/dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'FINANCE_VIEW' }] },
      {
        label: 'Maintenance billing',
        items: [
          { href: '/finance/maintenance/collections', label: 'Collections', icon: Wallet, permission: 'FINANCE_VIEW', billing: true, feature: 'BILLING' },
          { href: '/finance/maintenance/generate', label: 'Generate bills', icon: FileText, permission: 'BILL_GENERATE', billing: true, feature: 'BILLING' },
          { href: '/finance/maintenance/monthly-run', label: 'Monthly run', icon: CalendarCog, permission: 'BILL_GENERATE', billing: true, feature: 'BILLING' },
          { href: '/finance/maintenance/receipts', label: 'Maintenance receipts', icon: Receipt, permission: 'FINANCE_VIEW', billing: true, feature: 'BILLING' },
          { href: '/finance/maintenance/charge-heads', label: 'Charge heads', icon: ListChecks, permission: 'FINANCE_VIEW', billing: true, feature: 'BILLING' },
          { href: '/finance/maintenance/unit-charges', label: 'Unit charges', icon: House, permission: 'FINANCE_VIEW', billing: true, feature: 'BILLING' },
          { href: '/finance/maintenance/bill-format', label: 'Bill format and rules', icon: Settings, permission: 'FINANCE_VIEW', billing: true, feature: 'BILLING' },
        ],
      },
      {
        label: 'Invoices and expenses',
        items: [
          { href: '/finance/invoices', label: 'Invoices', icon: ReceiptIndianRupee, permission: 'FINANCE_VIEW', financeModule: 'invoicing' },
          { href: '/finance/expenses', label: 'Expenses', icon: HandCoins, permission: 'FINANCE_VIEW', financeModule: 'expenses' },
          { href: '/finance/parties', label: 'Customers and vendors', icon: Contact, permission: 'FINANCE_VIEW' },
          { href: '/finance/receivables', label: 'Receivables', icon: Wallet, permission: 'FINANCE_VIEW', financeModule: 'invoicing' },
          { href: '/finance/payables', label: 'Payables', icon: CreditCard, permission: 'FINANCE_VIEW', financeModule: 'expenses' },
        ],
      },
      {
        label: 'Accounting',
        items: [
          { href: '/finance/vouchers', label: 'Vouchers and day book', icon: NotebookPen, permission: ['REPORTS_VIEW', 'JOURNAL_POST'], financeModule: 'accounting' },
          { href: '/finance/accounts', label: 'Chart of accounts', icon: BookOpen, permission: 'FINANCE_VIEW', financeModule: 'accounting' },
          { href: '/finance/ledger', label: 'Ledger', icon: BookUser, permission: 'REPORTS_VIEW', financeModule: 'accounting' },
        ],
      },
      {
        label: 'Reports',
        items: [
          { href: '/finance/reports', label: 'Financial statements', icon: Scale, permission: 'REPORTS_VIEW', financeModule: 'reports' },
          { href: '/finance/reports/periodic', label: 'Daily, monthly, yearly', icon: CalendarRange, permission: 'REPORTS_VIEW', financeModule: 'reports' },
          { href: '/finance/reports/expenses', label: 'Expense report', icon: ChartColumn, permission: 'REPORTS_VIEW', financeModule: 'reports' },
          { href: '/finance/reports/invoices', label: 'Invoice report', icon: FileChartColumn, permission: 'REPORTS_VIEW', financeModule: 'reports' },
        ],
      },
      {
        label: 'Configuration',
        items: [
          { href: '/finance/settings', label: 'Finance settings', icon: Settings2, permission: 'SETTINGS_MANAGE' },
          { href: '/admin/dashboard', label: 'Back to administration', icon: ArrowLeft, accountRoles: ['ADMIN', 'SOCIETY_ADMIN', 'SUPER_ADMIN'] },
        ],
      },
    ],
  },
};


/** Groups with hidden items removed (disabled features, role-restricted items) and empty groups dropped. */
export function visibleGroups(
  portal: PortalConfig,
  features: Partial<Record<FeatureKey, boolean>> | undefined,
  accountRole: string | null,
  extra?: NavPredicate,
): NavGroup[] {
  return portal.groups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          (!i.feature || !features || features[i.feature] !== false) &&
          (!i.accountRoles || (accountRole !== null && i.accountRoles.includes(accountRole))) &&
          (!extra || extra(i)),
      ),
    }))
    .filter((g) => g.items.length > 0);
}

/** Bottom-tab destinations for phones: the portal's `mobileTabs` that are visible to this user. */
export function mobileTabItems(portal: PortalConfig, groups: NavGroup[]): NavItem[] {
  const all = groups.flatMap((g) => g.items);
  return (portal.mobileTabs ?? []).map((href) => all.find((i) => i.href === href)).filter((i): i is NavItem => !!i);
}

/** Active when on the item's page or one of its sub-pages (portal home matches exactly). */
export function isActive(pathname: string, href: string, home: string) {
  if (href === home) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * Breadcrumb trail for the top bar: portal › section › page (› sub-page). The page is the nav item
 * the path belongs to (longest matching href wins); deeper paths add "New", "Edit" or "Details".
 */
export function breadcrumbs(portal: PortalConfig, groups: NavGroup[], pathname: string): Crumb[] {
  const trail: Crumb[] = [{ label: portal.title, href: portal.home }];
  let best: { group: NavGroup; item: NavItem } | null = null;
  for (const group of groups) {
    for (const item of group.items) {
      if (!isActive(pathname, item.href, portal.home)) continue;
      if (!best || item.href.length > best.item.href.length) best = { group, item };
    }
  }
  if (!best) return trail;
  if (best.group.label) trail.push({ label: best.group.label });
  const deeper = pathname !== best.item.href;
  trail.push({ label: best.item.label, href: deeper ? best.item.href : undefined });
  if (deeper) {
    const last = pathname.split('/').filter(Boolean).pop() ?? '';
    trail.push({ label: last === 'new' ? 'New' : last === 'edit' ? 'Edit' : 'Details' });
  }
  return trail;
}

/** Where the notification bell's "View all" leads for each portal (v1 always sent everyone to /user). */
export const NOTIFICATIONS_HREF: Record<PortalRole, string> = {
  admin: '/admin/notifications',
  staff: '/staff/notifications',
  resident: '/user/notifications',
  finance: '/finance/dashboard',
};
