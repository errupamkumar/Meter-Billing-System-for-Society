'use client';

import { AppShell, NavItem } from '@/components/layout/app-shell';
import { Edit, ListChecks, BarChart, FileText, LifeBuoy, Bell, CalendarCog, CalendarCheck, Megaphone } from 'lucide-react'; // Removed Zap as it's not used here
import { usePathname } from 'next/navigation';
// Removed incorrect import of globals.css

const staffNavItems: NavItem[] = [
   { href: '/staff/dashboard', label: 'Dashboard', icon: BarChart },
   { href: '/staff/enter-reading', label: 'Enter Reading', icon: Edit, feature: 'METER_READINGS' },
   { href: '/staff/view-readings', label: 'View Readings', icon: ListChecks, feature: 'METER_READINGS' },
   { href: '/staff/generate-bills', label: 'Generate Bills', icon: FileText, feature: 'BILLING' },
   { href: '/staff/monthly-bill-generation', label: 'Monthly Bills', icon: CalendarCog, feature: 'BILLING' }, // New Menu Item
   { href: '/staff/bookings', label: 'Bookings', icon: CalendarCheck, feature: 'BOOKINGS' },
   { href: '/staff/broadcast', label: 'Broadcast', icon: Megaphone, feature: 'NOTIFICATIONS' },
   { href: '/staff/support', label: 'Support Tickets', icon: LifeBuoy, feature: 'SUPPORT' },
   { href: '/staff/notifications', label: 'Notifications', icon: Bell, feature: 'NOTIFICATIONS' },
];

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const updatedNavItems = staffNavItems.map(item => ({
    ...item,
    active: pathname === item.href || (item.href !== '/staff/dashboard' && pathname.startsWith(item.href)),
  }));

  return <AppShell navItems={updatedNavItems} title="Staff Portal">{children}</AppShell>;
}
