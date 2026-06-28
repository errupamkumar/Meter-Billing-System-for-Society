'use client';

import { AppShell, NavItem } from '@/components/layout/app-shell';
import { Settings, Users, Building, FileText, BarChart, Home, Landmark, Zap, Receipt , Bell, Plug, SlidersHorizontal} from 'lucide-react'; // Added Receipt
import { usePathname } from 'next/navigation'; // Import usePathname

// Updated Nav Items reflecting the new data model
const adminNavItems: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: BarChart },
  { href: '/admin/companies', label: 'Companies', icon: Landmark },
  { href: '/admin/complexes', label: 'Complexes', icon: Home },
  { href: '/admin/buildings', label: 'Buildings', icon: Building },
  { href: '/admin/units', label: 'Units', icon: Users },
  { href: '/admin/users', label: 'User Accounts', icon: Users },
  { href: '/admin/residents', label: 'Residents', icon: Users }, // Added dedicated Residents page
  { href: '/admin/meters', label: 'Meters', icon: Zap },
  { href: '/admin/billing', label: 'Billing Config', icon: FileText },
  { href: '/admin/transactions', label: 'Transactions', icon: Receipt }, // Added Transactions page
  { href: '/admin/notifications', label: 'Notifications', icon: Bell }, // Added Notifications page
  { href: '/admin/api-integration', label: 'API Integration', icon: Plug }, // New API Integration menu
  { href: '/admin/society-config', label: 'Society Config', icon: SlidersHorizontal }, // Feature toggles + branding
  { href: '/admin/settings', label: 'App Settings', icon: Settings },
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
