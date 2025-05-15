'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart, Users, Building, Settings, Zap, AlertTriangle, Loader2, Home, Landmark, FileText, Receipt } from "lucide-react"; // Added missing icons
import Link from 'next/link';

// Interface for the expected dashboard stats from the backend
interface AdminDashboardStats {
  totalUsers: number;
  totalUnits: number;
  totalBuildings: number;
  totalComplexes: number;
  metersWithRecentReadings: number; // Placeholder stat from backend
  flaggedReadingsCount: number;
}

// --- React Query Function ---
const fetchAdminDashboardStats = async (): Promise<AdminDashboardStats> => {
    console.log("Fetching admin dashboard stats...");
    // Use the new endpoint
    const { data } = await api.get<AdminDashboardStats>('/admin/dashboard/stats');
    console.log("Fetched admin stats:", data);
    return data;
};


export default function AdminDashboardPage() {
  // Fetch data using React Query
  const { data: stats, isLoading, error } = useQuery<AdminDashboardStats>({
    queryKey: ['adminDashboardStats'],
    queryFn: fetchAdminDashboardStats,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // --- Loading State ---
  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">Overview of the MeterMaestro application.</p>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(6)].map((_, i) => ( // Show placeholders for 6 cards
             <Card key={i}>
               <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                 <CardTitle className="text-sm font-medium h-5 w-1/2 bg-muted rounded animate-pulse"></CardTitle>
                 <div className="h-4 w-4 bg-muted rounded animate-pulse"></div>
               </CardHeader>
               <CardContent>
                 <div className="h-8 w-1/3 bg-muted rounded animate-pulse mb-2"></div>
                 <div className="h-4 w-3/4 bg-muted rounded animate-pulse mb-4"></div>
               </CardContent>
             </Card>
           ))}
        </div>
         <Card>
            <CardHeader>
                <CardTitle>System Status</CardTitle>
                <CardDescription>Overall application health.</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Checking status...</span>
            </CardContent>
         </Card>
      </div>
    );
  }

  // --- Error State ---
   if (error || !stats) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold">Admin Dashboard</h1>
         <Card className="border-destructive">
           <CardHeader><CardTitle className="text-destructive">Error Loading Dashboard</CardTitle></CardHeader>
           <CardContent>
             <p>Could not load dashboard statistics. Please try again later.</p>
             {error && <p className="text-sm text-destructive/80 mt-2">Error: {error.message}</p>}
           </CardContent>
         </Card>
       </div>
     );
   }

  // --- Success State ---
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      <p className="text-muted-foreground">Overview of the MeterMaestro application.</p>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Total Users */}
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{stats.totalUsers}</div>
                  <p className="text-xs text-muted-foreground">Admin, Staff, and Residents</p>
                  <Button variant="link" size="sm" asChild className="px-0 pt-2">
                      <Link href="/admin/users">Manage Users</Link>
                  </Button>
              </CardContent>
          </Card>
          {/* Total Complexes */}
           <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Complexes</CardTitle>
                  <Home className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{stats.totalComplexes}</div>
                  <p className="text-xs text-muted-foreground">Housing Complexes Managed</p>
                   <Button variant="link" size="sm" asChild className="px-0 pt-2">
                      <Link href="/admin/complexes">Manage Complexes</Link>
                  </Button>
              </CardContent>
          </Card>
          {/* Total Buildings */}
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Buildings</CardTitle>
                  <Building className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{stats.totalBuildings}</div>
                  <p className="text-xs text-muted-foreground">Buildings across complexes</p>
                  <Button variant="link" size="sm" asChild className="px-0 pt-2">
                      <Link href="/admin/buildings">Manage Buildings</Link>
                  </Button>
              </CardContent>
          </Card>
           {/* Total Units */}
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Units</CardTitle>
                  {/* Using Users icon for Units/Apartments */}
                  <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{stats.totalUnits}</div>
                  <p className="text-xs text-muted-foreground">Apartments/Wings Managed</p>
                   <Button variant="link" size="sm" asChild className="px-0 pt-2">
                      <Link href="/admin/units">Manage Units</Link>
                  </Button>
              </CardContent>
          </Card>
           {/* Meters with Recent Readings */}
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Recent Readings</CardTitle>
                  <Zap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{stats.metersWithRecentReadings}</div>
                  <p className="text-xs text-muted-foreground">Readings entered in last 30 days (Placeholder)</p>
                  <Button variant="link" size="sm" asChild className="px-0 pt-2">
                      <Link href="/staff/view-readings">View Readings</Link>
                  </Button>
              </CardContent>
          </Card>
          {/* Flagged Readings */}
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Flagged Readings</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{stats.flaggedReadingsCount}</div>
                  <p className="text-xs text-muted-foreground">Readings needing review</p>
                   <Button variant="link" size="sm" asChild className="px-0 pt-2">
                      <Link href="/staff/view-readings?flagged=true">Review Flagged</Link>
                  </Button>
              </CardContent>
          </Card>

      </div>

      {/* Quick Actions */}
      <Card>
          <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Access key administrative areas.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
                <Button variant="outline" asChild>
                    <Link href="/admin/companies"><Landmark className="mr-2 h-4 w-4" /> Companies</Link>
                </Button>
                <Button variant="outline" asChild>
                    <Link href="/admin/complexes"><Home className="mr-2 h-4 w-4" /> Complexes</Link>
                </Button>
                <Button variant="outline" asChild>
                    <Link href="/admin/buildings"><Building className="mr-2 h-4 w-4" /> Buildings</Link>
                </Button>
                <Button variant="outline" asChild>
                    <Link href="/admin/units"><Users className="mr-2 h-4 w-4" /> Units</Link>
                </Button>
                 <Button variant="outline" asChild>
                    <Link href="/admin/users"><Users className="mr-2 h-4 w-4" /> User Accounts</Link>
                </Button>
                <Button variant="outline" asChild>
                    <Link href="/admin/meters"><Zap className="mr-2 h-4 w-4" /> Meters</Link>
                </Button>
                 <Button variant="outline" asChild>
                    <Link href="/admin/billing"><FileText className="mr-2 h-4 w-4" /> Billing Config</Link>
                </Button>
                 <Button variant="outline" asChild>
                    <Link href="/admin/transactions"><Receipt className="mr-2 h-4 w-4" /> Transactions</Link>
                </Button>
                 <Button variant="outline" asChild>
                    <Link href="/admin/settings"><Settings className="mr-2 h-4 w-4" /> App Settings</Link>
                </Button>
          </CardContent>
      </Card>

    </div>
  );
}
