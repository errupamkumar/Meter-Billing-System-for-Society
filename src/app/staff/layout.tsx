'use client';

import { AppShell, NavItem } from '@/components/layout/app-shell';
import { Edit, ListChecks, BarChart } from 'lucide-react';
import { usePathname } from 'next/navigation';

const staffNavItems: NavItem[] = [
   { href: '/staff/dashboard', label: 'Dashboard', icon: BarChart },
   { href: '/staff/enter-reading', label: 'Enter Reading', icon: Edit },
   { href: '/staff/view-readings', label: 'View Readings', icon: ListChecks },
];

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const updatedNavItems = staffNavItems.map(item => ({
    ...item,
    active: pathname === item.href || (item.href !== '/staff/dashboard' && pathname.startsWith(item.href)),
  }));

  return <AppShell navItems={updatedNavItems} title="Staff Portal">{children}</AppShell>;
}
