'use client';

import { AppShell, NavItem } from '@/components/layout/app-shell';
import { Edit, ListChecks, BarChart, FileText, LifeBuoy, Bell, CalendarCog } from 'lucide-react'; // Removed Zap as it's not used here
import { usePathname } from 'next/navigation';
// Removed incorrect import of globals.css

const staffNavItems: NavItem[] = [
   { href: '/staff/dashboard', label: 'Dashboard', icon: BarChart },
   { href: '/staff/enter-reading', label: 'Enter Reading', icon: Edit },
   { href: '/staff/view-readings', label: 'View Readings', icon: ListChecks },
   { href: '/staff/generate-bills', label: 'Generate Bills', icon: FileText },
   { href: '/staff/monthly-bill-generation', label: 'Monthly Bills', icon: CalendarCog }, // New Menu Item
   { href: '/staff/support', label: 'Support Tickets', icon: LifeBuoy }, 
   { href: '/staff/notifications', label: 'Notifications', icon: Bell },
];

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const updatedNavItems = staffNavItems.map(item => ({
    ...item,
    active: pathname === item.href || (item.href !== '/staff/dashboard' && pathname.startsWith(item.href)),
  }));

  return <AppShell navItems={updatedNavItems} title="Staff Portal">{children}</AppShell>;
}
