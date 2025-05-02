'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { BarChart, Users, Building, Settings, Zap, AlertTriangle, Loader2 } from "lucide-react"; // Added Zap, AlertTriangle, Loader2

// Interface for the expected dashboard stats from the backend
interface AdminDashboardStats {
  totalUsers: number;
  totalUnits: number; // Changed from totalApartments
  totalBuildings: number;
  totalComplexes: number;
  metersWithRecentReadings: number; // Example stat
  flaggedReadingsCount: number; // Example stat
}

// --- React Query Function ---
const fetchAdminDashboardStats = async (): Promise<AdminDashboardStats> => {
    console.log("Fetching admin dashboard stats...");
    // Assuming an endpoint like /api/admin/dashboard/stats
    const { data } = await api.get<AdminDashboardStats>('/admin/dashboard/stats');
    console.log("Fetched admin stats:", data);
    return data;
};


export default function AdminDashboardPage() {
  // Fetch data using React Query
  const { data: stats, isLoading, error } = useQuery<AdminDashboardStats>({
    queryKey: ['adminDashboardStats'],
    queryFn: fetchAdminDashboardStats,
    // staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // --- Loading State ---
  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">Overview of the MeterMaestro application.</p>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => ( // Show placeholders for 4 cards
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
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            {/* <p className="text-xs text-muted-foreground">+2 from last month</p> */}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Managed Units</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUnits}</div>
             <p className="text-xs text-muted-foreground">In {stats.totalBuildings} Buildings / {stats.totalComplexes} Complexes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meters Active</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.metersWithRecentReadings}</div>
            <p className="text-xs text-muted-foreground">With recent readings</p>
          </CardContent>
        </Card>
         <Card className={stats.flaggedReadingsCount > 0 ? "border-orange-500" : ""}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Flagged Readings</CardTitle>
            <AlertTriangle className={`h-4 w-4 ${stats.flaggedReadingsCount > 0 ? 'text-orange-500' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${stats.flaggedReadingsCount > 0 ? 'text-orange-600' : ''}`}>{stats.flaggedReadingsCount}</div>
             <p className="text-xs text-muted-foreground">Require review</p>
          </CardContent>
        </Card>
      </div>

       <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <CardDescription>Overall application health.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
              {/* TODO: Fetch actual health status from backend actuator/health endpoint */}
             <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse"></div>
             <span className="text-sm font-medium text-green-600">Operational</span>
             {/* Or show error/warning state */}
          </CardContent>
        </Card>

    </div>
  );
}
