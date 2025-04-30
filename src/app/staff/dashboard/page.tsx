import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit, ListChecks, AlertTriangle } from "lucide-react";
import Link from "next/link";

export default function StaffDashboardPage() {
  // Mock data - replace with actual data fetching
  const tasks = {
    readingsDue: 12,
    readingsEnteredToday: 5,
     flaggedReadings: 2,
  };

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
            <div className="text-2xl font-bold">{tasks.readingsDue}</div>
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
            <div className="text-2xl font-bold">{tasks.readingsEnteredToday}</div>
             <p className="text-xs text-muted-foreground">Readings submitted</p>
             <Button asChild variant="outline" size="sm" className="mt-4">
                <Link href="/staff/view-readings">View History</Link>
            </Button>
          </CardContent>
        </Card>
        <Card className="border-destructive bg-destructive/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-destructive">Flagged Readings</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{tasks.flaggedReadings}</div>
            <p className="text-xs text-destructive/80">Require review</p>
             <Button variant="destructive" size="sm" className="mt-4">
                Review Flags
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
        </CardContent>
      </Card>

    </div>
  );
}
