'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Gauge, History, FileText, CreditCard, AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { format, parseISO, isValid } from 'date-fns';

// Interface for the expected dashboard data from the backend
interface UserDashboardData {
  currentReading?: number | null; // Use MeterReadingDto?
  currentReadingDate?: string | null; // ISO String
  lastMonthUsage?: number | null; // kWh
  currentBillAmount?: number | string | null; // BigDecimal
  billDueDate?: string | null; // ISO Date String
  paymentStatus?: 'DRAFT' | 'GENERATED' | 'SENT' | 'PAID' | 'PARTIALLY_PAID' | 'OVERDUE' | 'CANCELLED' | null;
  currentBillId?: string | null;
}

// --- React Query Function ---
const fetchUserDashboardData = async (): Promise<UserDashboardData> => {
    console.log("Fetching user dashboard data...");
    // Assuming an endpoint like /api/user/dashboard or similar
    // Backend automatically uses logged-in user context
    const { data } = await api.get<UserDashboardData>('/user/dashboard');
    console.log("Fetched dashboard data:", data);
    return data;
};

export default function UserDashboardPage() {
  // Fetch data using React Query
  const { data: userData, isLoading, error } = useQuery<UserDashboardData>({
    queryKey: ['userDashboardData'],
    queryFn: fetchUserDashboardData,
    // Optional: Add staleTime or refetchInterval if needed
    // staleTime: 1000 * 60 * 1, // 1 minute
  });

   const getDisplayStatus = (status: UserDashboardData['paymentStatus']): string => {
       if (!status) return "N/A";
       switch (status) {
            case 'PAID': return 'Paid';
            case 'GENERATED': return 'Due'; // Display 'Due' for generated bills
            case 'SENT': return 'Due'; // Display 'Due' for sent bills
            case 'OVERDUE': return 'Overdue';
            case 'PARTIALLY_PAID': return 'Partially Paid';
            case 'DRAFT': return 'Draft';
            case 'CANCELLED': return 'Cancelled';
            default: return status; // Fallback
       }
   };

   const formatDateSafe = (dateString: string | undefined | null, formatString: string = 'PP') => { // PP = 'Sep 15, 2024'
      if (!dateString) return 'N/A';
      try {
          const date = parseISO(dateString); // Assumes ISO string
          return isValid(date) ? format(date, formatString) : 'Invalid Date';
      } catch {
          return 'Invalid Date';
      }
   };

  const isOverdue = userData?.paymentStatus === "OVERDUE";
  const displayStatus = getDisplayStatus(userData?.paymentStatus);
  const currentBillAmountNum = userData?.currentBillAmount !== null && userData?.currentBillAmount !== undefined ? parseFloat(userData.currentBillAmount.toString()) : null;
  const isPayable = userData?.paymentStatus && ['GENERATED', 'SENT', 'OVERDUE', 'PARTIALLY_PAID'].includes(userData.paymentStatus);

  // --- Loading State ---
   if (isLoading) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold">Resident Dashboard</h1>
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
       </div>
     );
   }

   // --- Error State ---
   if (error || !userData) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold">Resident Dashboard</h1>
         <Card className="border-destructive">
           <CardHeader><CardTitle className="text-destructive">Error Loading Dashboard</CardTitle></CardHeader>
           <CardContent>
             <p>Could not load your dashboard information. Please try again later.</p>
             {error && <p className="text-sm text-destructive/80 mt-2">Error: {error.message}</p>}
           </CardContent>
         </Card>
       </div>
     );
   }


  // --- Success State ---
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Resident Dashboard</h1>
      <p className="text-muted-foreground">Your apartment's electricity usage and billing.</p>

      {isOverdue && (
         <Card className="border-destructive bg-destructive/10">
           <CardHeader className="flex flex-row items-center gap-4 space-y-0">
             <AlertCircle className="h-6 w-6 text-destructive" />
             <div>
               <CardTitle className="text-destructive">Payment Overdue</CardTitle>
               <CardDescription className="text-destructive/80">
                 Your bill payment is past the due date. Please pay immediately.
               </CardDescription>
             </div>
           </CardHeader>
           <CardContent>
               {userData.currentBillId && currentBillAmountNum !== null && (
                  <Button asChild variant="destructive">
                     <Link href={`/user/payment?billId=${userData.currentBillId}&amount=${currentBillAmountNum}`}>Pay Now</Link>
                  </Button>
               )}
           </CardContent>
         </Card>
      )}

       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Meter Reading</CardTitle>
            <Gauge className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
                {userData.currentReading !== null && userData.currentReading !== undefined ? userData.currentReading.toLocaleString() : 'N/A'}
                <span className="text-sm text-muted-foreground"> kWh</span>
            </div>
            <p className="text-xs text-muted-foreground">
                As of {formatDateSafe(userData.currentReadingDate, 'Pp')} {/* Format like 'Sep 15, 2024, 10:00 AM' */}
            </p>
             <Button asChild variant="link" size="sm" className="p-0 h-auto mt-2">
                <Link href="/user/history">View History</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Bill</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${isOverdue ? 'text-destructive' : ''}`}>
                {currentBillAmountNum !== null ? `$${currentBillAmountNum.toFixed(2)}` : 'N/A'}
            </div>
            <p className={`text-xs ${isOverdue ? 'text-destructive/80 font-semibold' : 'text-muted-foreground'}`}>
              Due: {formatDateSafe(userData.billDueDate)} ({displayStatus})
            </p>
             {isPayable && userData.currentBillId && currentBillAmountNum !== null && (
                 <Button asChild size="sm" className="mt-2">
                     <Link href={`/user/payment?billId=${userData.currentBillId}&amount=${currentBillAmountNum}`}>Make Payment</Link>
                 </Button>
              )}
               {!isPayable && userData.paymentStatus === 'PAID' && (
                  <p className="text-xs text-green-600 mt-2">Payment complete.</p>
               )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Month's Usage</CardTitle>
             <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
                {userData.lastMonthUsage !== null && userData.lastMonthUsage !== undefined ? userData.lastMonthUsage.toLocaleString() : 'N/A'}
                <span className="text-sm text-muted-foreground"> kWh</span>
            </div>
            <p className="text-xs text-muted-foreground">Usage for the previous billing period</p>
             {/* Optionally add a small chart or comparison */}
          </CardContent>
        </Card>

      </div>

       <Card>
        <CardHeader>
          <CardTitle>Quick Links</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
           <Button asChild variant="secondary">
             <Link href="/user/bills">
               <FileText className="mr-2 h-4 w-4" /> View Past Bills
             </Link>
           </Button>
            <Button asChild variant="secondary">
             <Link href="/user/history">
               <History className="mr-2 h-4 w-4" /> View Reading History
             </Link>
           </Button>
           <Button asChild disabled={!isPayable || !userData.currentBillId || currentBillAmountNum === null}>
             <Link href={isPayable && userData.currentBillId && currentBillAmountNum !== null ? `/user/payment?billId=${userData.currentBillId}&amount=${currentBillAmountNum}` : '#'}>
               <CreditCard className="mr-2 h-4 w-4" /> Make Payment
             </Link>
           </Button>
        </CardContent>
      </Card>

    </div>
  );
}
