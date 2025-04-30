'use client';

import { AppShell, NavItem } from '@/components/layout/app-shell';
import { Settings, Users, Building, FileText, BarChart } from 'lucide-react';
import { usePathname } from 'next/navigation'; // Import usePathname

const adminNavItems: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: BarChart },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
  { href: '/admin/users', label: 'Manage Users', icon: Users },
  { href: '/admin/apartments', label: 'Manage Apartments', icon: Building },
  { href: '/admin/billing', label: 'Billing Config', icon: FileText },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(); // Get current path

  // Update active state based on current path
  const updatedNavItems = adminNavItems.map(item => ({
    ...item,
    active: pathname === item.href || (item.href !== '/admin/dashboard' && pathname.startsWith(item.href)),
  }));


  return <AppShell navItems={updatedNavItems} title="Admin Portal">{children}</AppShell>;
}
