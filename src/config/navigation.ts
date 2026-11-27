/**
 * Portal navigation registry. To add a page to a portal: create the route under src/app/<portal>/,
 * then add one entry here. `feature` hides the item when the society disables that module;
 * `accountRoles` restricts it to specific account roles (e.g. the platform super-admin).
 */
import {
  BookUser,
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
  Settings,
  SlidersHorizontal,
  UserRound,
  Users,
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
}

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
          { href: '/admin/billing', label: 'Bill items', icon: FileText },
          { href: '/admin/transactions', label: 'Transactions', icon: Receipt },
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
          { href: '/admin/settings', label: 'Billing settings', icon: Settings },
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
    groups: [
      { items: [{ href: '/staff/dashboard', label: 'Overview', icon: LayoutDashboard }] },
      {
        label: 'Readings',
        items: [
          { href: '/staff/enter-reading', label: 'Enter reading', icon: PencilLine, feature: 'METER_READINGS' },
          { href: '/staff/view-readings', label: 'Readings', icon: ListChecks, feature: 'METER_READINGS' },
        ],
      },
      {
        label: 'Billing',
        items: [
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
};

/** Groups with hidden items removed (disabled features, role-restricted items) and empty groups dropped. */
export function visibleGroups(
  portal: PortalConfig,
  features: Partial<Record<FeatureKey, boolean>> | undefined,
  accountRole: string | null,
): NavGroup[] {
  return portal.groups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          (!i.feature || !features || features[i.feature] !== false) &&
          (!i.accountRoles || (accountRole !== null && i.accountRoles.includes(accountRole))),
      ),
    }))
    .filter((g) => g.items.length > 0);
}

/** Active when on the item's page or one of its sub-pages (portal home matches exactly). */
export function isActive(pathname: string, href: string, home: string) {
  if (href === home) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Where the notification bell's "View all" leads for each portal (v1 always sent everyone to /user). */
export const NOTIFICATIONS_HREF: Record<PortalRole, string> = {
  admin: '/admin/notifications',
  staff: '/staff/notifications',
  resident: '/user/notifications',
};
