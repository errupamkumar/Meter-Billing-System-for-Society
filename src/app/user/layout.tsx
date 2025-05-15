'use client';

import { AppShell, NavItem } from '@/components/layout/app-shell';
import { Gauge, History, FileText, CreditCard, LifeBuoy, Bell, BookUser } from 'lucide-react';
import { usePathname } from 'next/navigation';

const userNavItems: NavItem[] = [
  { href: '/user/dashboard', label: 'Dashboard', icon: Gauge },
  { href: '/user/history', label: 'Reading History', icon: History },
  { href: '/user/bills', label: 'View Bills', icon: FileText },
  { href: '/user/ledger', label: 'Account Ledger', icon: BookUser }, // New Ledger Item
  { href: '/user/payment', label: 'Make Payment', icon: CreditCard },
  { href: '/user/support', label: 'Support Center', icon: LifeBuoy }, 
  { href: '/user/notifications', label: 'Notifications', icon: Bell }
  
];

export default function UserLayout({ children }: { children: React.ReactNode }) {
   const pathname = usePathname();

   const updatedNavItems = userNavItems.map(item => ({
     ...item,
     active: pathname === item.href || (item.href !== '/user/dashboard' && pathname.startsWith(item.href)),
   }));

  return <AppShell navItems={updatedNavItems} title="Resident Portal">{children}</AppShell>;
}
