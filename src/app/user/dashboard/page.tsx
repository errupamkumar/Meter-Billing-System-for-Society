// @ts-nocheck
'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Gauge, History, FileText, CreditCard, AlertCircle, Loader2, LifeBuoy } from "lucide-react";
import Link from "next/link";
import { format, parseISO, isValid } from 'date-fns';
import { Badge } from '@/components/ui/badge'; // Import Badge

// Interface for the expected dashboard data from the backend
// Matches UserDashboardDto from backend
interface UserDashboardData {
  currentReadingValue?: number | null;
  currentReadingDate?: string | null; // ISO String
  lastMonthUsageKwh?: number | null;
  currentBillAmountDue?: number | null;
  currentBillDueDate?: string | null; // ISO Date String
  currentBillStatus?: 'DRAFT' | 'GENERATED' | 'SENT' | 'PAID' | 'PARTIALLY_PAID' | 'OVERDUE' | 'CANCELLED' | null;
  currentBillId?: string | null;
  unitNumber?: string | null;
  buildingName?: string | null;
  complexName?: string | null;
}

// --- React Query Function ---
const fetchUserDashboardData = async (): Promise<UserDashboardData> => {
    console.log("Fetching user dashboard data...");
    const { data } = await api.get<UserDashboardData>('/user/dashboard');
    console.log("Fetched dashboard data:", data);
    return data;
};

export default function UserDashboardPage() {
  const { data: userData, isLoading, error } = useQuery<UserDashboardData>({
    queryKey: ['userDashboardData'],
    queryFn: fetchUserDashboardData,
    staleTime: 1000 * 60 * 1, // 1 minute
  });

   const getDisplayStatus = (status: UserDashboardData['currentBillStatus']): string => {
       if (!status) return "N/A";
       switch (status) {
            case 'PAID': return 'Paid';
            case 'GENERATED': return 'Due';
            case 'SENT': return 'Due';
            case 'OVERDUE': return 'Overdue';
            case 'PARTIALLY_PAID': return 'Partially Paid';
            case 'DRAFT': return 'Draft';
            case 'CANCELLED': return 'Cancelled';
            default: return status;
       }
   };

    const getStatusBadgeVariant = (status: UserDashboardData['currentBillStatus']): 'default' | 'secondary' | 'destructive' | 'outline' => {
     switch (status) {
       case 'PAID': return 'secondary';
       case 'GENERATED':
       case 'SENT': return 'outline';
       case 'OVERDUE': return 'destructive';
       case 'PARTIALLY_PAID': return 'default';
       default: return 'outline';
     }
   };


   const formatDateSafe = (dateString: string | undefined | null, formatString: string = 'PP') => {
      if (!dateString) return 'N/A';
      try {
          const date = parseISO(dateString);
          return isValid(date) ? format(date, formatString) : 'Invalid Date';
      } catch {
          return 'Invalid Date';
      }
   };

  const isOverdue = userData?.currentBillStatus === "OVERDUE";
  const displayStatus = getDisplayStatus(userData?.currentBillStatus);
  const currentBillAmountNum = userData?.currentBillAmountDue;
  const isPayable = userData?.currentBillStatus && ['GENERATED', 'SENT', 'OVERDUE', 'PARTIALLY_PAID'].includes(userData.currentBillStatus);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Resident Dashboard</h1>
        <p className="text-muted-foreground">Your apartment's electricity usage and billing.</p>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium h-5 w-1/2 bg-muted rounded animate-pulse"></CardTitle>
                <div className="h-4 w-4 bg-muted rounded animate-pulse"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 w-1/3 bg-muted rounded animate-pulse mb-2"></div>
                <div className="h-4 w-3/4 bg-muted rounded animate-pulse mb-4"></div>
                <div className="h-9 w-24 bg-muted rounded animate-pulse"></div>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader><CardTitle>Quick Links</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <div className="h-9 w-40 bg-muted rounded animate-pulse"></div>
            <div className="h-9 w-44 bg-muted rounded animate-pulse"></div>
            <div className="h-9 w-40 bg-muted rounded animate-pulse"></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !userData) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Resident Dashboard</h1>
        <Card className="border-destructive">
          <CardHeader><CardTitle className="text-destructive">Error Loading Dashboard</CardTitle></CardHeader>
          <CardContent>
            <p>Could not load your dashboard information. Please try again later.</p>
            {error && <p className="text-sm text-destructive/80 mt-2">Error: {(error as Error).message}</p>}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Resident Dashboard</h1>
      <p className="text-muted-foreground">
        Welcome! Manage your electricity usage for Unit {userData.unitNumber || 'N/A'} in {userData.buildingName || 'N/A'}, {userData.complexName || 'N/A'}.
      </p>

      {isOverdue && (
        <Card className="bg-destructive/10 border-destructive">
          <CardHeader className="flex flex-row items-center gap-2 pb-2">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <CardTitle className="text-destructive text-lg">Bill Overdue</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-destructive/90">Your latest bill is overdue. Please make a payment soon to avoid any inconvenience.</p>
            {userData.currentBillId && currentBillAmountNum !== null && currentBillAmountNum !== undefined && (
              <Button size="sm" className="mt-2 bg-destructive hover:bg-destructive/90 text-destructive-foreground" asChild>
                <Link href={`/user/payment?billId=${userData.currentBillId}&amount=${currentBillAmountNum}`}>Pay Now</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Bill</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {currentBillAmountNum !== null && currentBillAmountNum !== undefined ? (
              <div className="text-2xl font-bold">${currentBillAmountNum.toFixed(2)}</div>
            ) : (
              <div className="text-2xl font-bold">N/A</div>
            )}
            <p className="text-xs text-muted-foreground">
              Due by: {formatDateSafe(userData.billDueDate)}
            </p>
             <Badge variant={getStatusBadgeVariant(userData.currentBillStatus)} className="mt-1 text-xs">{displayStatus}</Badge>
             {isPayable && userData.currentBillId && currentBillAmountNum !== null && currentBillAmountNum !== undefined && (
                <Button variant="default" size="sm" className="mt-2 w-full" asChild>
                   <Link href={`/user/payment?billId=${userData.currentBillId}&amount=${currentBillAmountNum}`}>Pay Bill</Link>
                </Button>
             )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Meter Reading</CardTitle>
            <Gauge className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userData.currentReadingValue?.toLocaleString() ?? 'N/A'} kWh</div>
            <p className="text-xs text-muted-foreground">
              As of {formatDateSafe(userData.currentReadingDate)}
            </p>
             <Button variant="link" size="sm" className="px-0 pt-2" asChild>
                <Link href="/user/history">View Reading History</Link>
             </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Month's Usage</CardTitle>
            <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userData.lastMonthUsageKwh?.toLocaleString() ?? 'N/A'} kWh</div>
            <p className="text-xs text-muted-foreground">Usage for the previous billing cycle.</p>
            <Button variant="link" size="sm" className="px-0 pt-2" asChild>
                <Link href="/user/history">View Usage Details</Link>
             </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Links</CardTitle>
          <CardDescription>Access common features quickly.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <Button variant="outline" asChild>
            <Link href="/user/bills"><FileText className="mr-2 h-4 w-4" /> View All Bills</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/user/payment"><CreditCard className="mr-2 h-4 w-4" /> Make a Payment</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/user/support"><LifeBuoy className="mr-2 h-4 w-4" /> Support Center</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
