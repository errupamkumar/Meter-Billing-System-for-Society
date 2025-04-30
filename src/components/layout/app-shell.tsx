import React from 'react';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarTrigger,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
} from '@/components/ui/sidebar'; // Assuming sidebar components exist
import { Gauge, LogOut } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation'; // Use next/navigation for App Router
import { useToast } from '@/hooks/use-toast';

interface AppShellProps {
  children: React.ReactNode;
  navItems: NavItem[];
  title: string;
}

export interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  active?: boolean; // Optional: to highlight active link
}

export function AppShell({ children, navItems, title }: AppShellProps) {
  const router = useRouter();
  const { toast } = useToast();

  const handleLogout = () => {
    // Add actual logout logic here (e.g., clear session, call API)
    toast({ title: 'Logged Out', description: 'Redirecting to login page...' });
    router.push('/'); // Redirect to login page
  };

  return (
    <SidebarProvider defaultOpen>
      <Sidebar>
        <SidebarHeader className="flex items-center justify-between p-4">
           <div className="flex items-center gap-2">
            <Gauge className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-semibold">MeterMaestro</h1>
           </div>
          <SidebarTrigger className="hidden md:flex" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href} passHref legacyBehavior>
                  <SidebarMenuButton
                     isActive={item.active} // Use the active prop
                     tooltip={item.label}
                   >
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
           <Button variant="ghost" className="w-full justify-start gap-2" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </Button>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-background/80 px-4 backdrop-blur-sm md:justify-end">
          <SidebarTrigger className="md:hidden" /> {/* Mobile trigger */}
          <h2 className="text-lg font-semibold md:hidden">{title}</h2> {/* Show title on mobile */}
          {/* Add user profile/settings dropdown here if needed */}
        </header>
        <main className="flex-1 p-4 md:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
