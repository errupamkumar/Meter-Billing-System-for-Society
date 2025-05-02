'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit, ListChecks, AlertTriangle, Loader2 } from "lucide-react";
import Link from "next/link";

// Interface for the expected dashboard stats from the backend
interface StaffDashboardStats {
  readingsDue: number;
  readingsEnteredToday: number;
  flaggedReadings: number;
}

// --- React Query Function ---
const fetchStaffDashboardStats = async (): Promise<StaffDashboardStats> => {
    console.log("Fetching staff dashboard stats...");
    // Assuming an endpoint like /api/staff/dashboard/stats
    const { data } = await api.get<StaffDashboardStats>('/staff/dashboard/stats');
    console.log("Fetched stats:", data);
    return data;
};


export default function StaffDashboardPage() {
  // Fetch data using React Query
  const { data: stats, isLoading, error } = useQuery<StaffDashboardStats>({
    queryKey: ['staffDashboardStats'],
    queryFn: fetchStaffDashboardStats,
    // Optional: Add staleTime or refetchInterval if needed
    // staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // --- Loading State ---
  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Staff Dashboard</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium h-5 bg-muted rounded animate-pulse"></CardTitle>
                 <div className="h-4 w-4 bg-muted rounded animate-pulse"></div>
              </CardHeader>
              <CardContent>
                 <div className="h-8 w-1/2 bg-muted rounded animate-pulse mb-2"></div>
                 <div className="h-4 w-3/4 bg-muted rounded animate-pulse mb-4"></div>
                 <div className="h-9 w-24 bg-muted rounded animate-pulse"></div>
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
         <h1 className="text-3xl font-bold">Staff Dashboard</h1>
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
      <h1 className="text-3xl font-bold">Staff Dashboard</h1>
      <p className="text-muted-foreground">Manage meter readings efficiently.</p>

       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Readings Due</CardTitle>
            <Edit className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.readingsDue}</div>
            <p className="text-xs text-muted-foreground">Apartments need readings</p>
            <Button asChild size="sm" className="mt-4">
                <Link href="/staff/enter-reading">Enter Readings</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Entered Today</CardTitle>
             <ListChecks className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.readingsEnteredToday}</div>
             <p className="text-xs text-muted-foreground">Readings submitted</p>
             <Button asChild variant="outline" size="sm" className="mt-4">
                <Link href="/staff/view-readings">View History</Link>
            </Button>
          </CardContent>
        </Card>
        <Card className={stats.flaggedReadings > 0 ? "border-destructive bg-destructive/10" : ""}>
          <CardHeader className="pb-2">
            <CardTitle className={`text-sm font-medium ${stats.flaggedReadings > 0 ? 'text-destructive' : ''}`}>
                Flagged Readings
            </CardTitle>
            <AlertTriangle className={`h-4 w-4 ${stats.flaggedReadings > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${stats.flaggedReadings > 0 ? 'text-destructive' : ''}`}>
                {stats.flaggedReadings}
            </div>
            <p className={`text-xs ${stats.flaggedReadings > 0 ? 'text-destructive/80' : 'text-muted-foreground'}`}>Require review</p>
             <Button
                asChild // Use asChild to make the Button act like a Link
                variant={stats.flaggedReadings > 0 ? "destructive" : "outline"}
                size="sm"
                className="mt-4"
             >
                 <Link href="/staff/view-readings?flagged=true"> {/* Link to view-readings with filter */}
                    Review Flags
                 </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
           <Button asChild>
             <Link href="/staff/enter-reading">
               <Edit className="mr-2 h-4 w-4" /> Start Entering Readings
             </Link>
           </Button>
           <Button variant="secondary" asChild>
             <Link href="/staff/view-readings">
               <ListChecks className="mr-2 h-4 w-4" /> View All Readings
             </Link>
           </Button>
           <Button variant="secondary" asChild>
             <Link href="/staff/generate-bills">
               {/* Use an appropriate icon like FileText */}
               <FileText className="mr-2 h-4 w-4" /> Generate Bills
             </Link>
           </Button>
        </CardContent>
      </Card>

    </div>
  );
}
