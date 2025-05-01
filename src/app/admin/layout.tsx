'use client';

import { AppShell, NavItem } from '@/components/layout/app-shell';
import { Settings, Users, Building, FileText, BarChart, Home, Landmark, Zap } from 'lucide-react'; // Added Home, Landmark, Zap
import { usePathname } from 'next/navigation'; // Import usePathname

// Updated Nav Items reflecting the new data model
const adminNavItems: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: BarChart },
  // Consider adding pages for managing the new entities
  { href: '/admin/companies', label: 'Companies', icon: Landmark }, // New
  { href: '/admin/complexes', label: 'Complexes', icon: Home }, // New
  { href: '/admin/buildings', label: 'Buildings', icon: Building }, // Changed context from Apartments
  { href: '/admin/units', label: 'Units', icon: Users }, // Changed context from Users to Units (where users live)
  { href: '/admin/users', label: 'User Accounts', icon: Users }, // Kept for managing logins/roles
  { href: '/admin/meters', label: 'Meters', icon: Zap }, // New
  { href: '/admin/billing', label: 'Billing Config', icon: FileText },
  { href: '/admin/settings', label: 'App Settings', icon: Settings }, // Renamed slightly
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
