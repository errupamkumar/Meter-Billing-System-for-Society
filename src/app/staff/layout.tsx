'use client';

import { AppShell, NavItem } from '@/components/layout/app-shell';
import { Edit, ListChecks, BarChart, FileText, Zap } from 'lucide-react'; // Added Zap back, confirm needed icons
import { usePathname } from 'next/navigation';

const staffNavItems: NavItem[] = [
   { href: '/staff/dashboard', label: 'Dashboard', icon: BarChart },
   { href: '/staff/enter-reading', label: 'Enter Reading', icon: Edit },
   { href: '/staff/view-readings', label: 'View Readings', icon: ListChecks },
   { href: '/staff/generate-bills', label: 'Generate Bills', icon: FileText }, // This item should already be here and correct
];

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const updatedNavItems = staffNavItems.map(item => ({
    ...item,
    active: pathname === item.href || (item.href !== '/staff/dashboard' && pathname.startsWith(item.href)),
  }));

  // Added Zap icon as it was removed in previous steps but might be needed elsewhere.
  // If Zap is NOT needed for any admin/staff pages, it can be removed from the import.

  return <AppShell navItems={updatedNavItems} title="Staff Portal">{children}</AppShell>;
}
