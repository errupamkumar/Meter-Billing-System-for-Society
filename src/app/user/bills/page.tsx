'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Download, CreditCard, Loader2 } from "lucide-react";
import { format, parseISO, isValid } from 'date-fns';
import Link from 'next/link';
// Import the BillDto type which should align with backend response
import type { BillDto } from '@/types/dto';

// --- React Query Function ---
const fetchUserBills = async (): Promise<BillDto[]> => {
  console.log("Fetching user bills...");
  // Assuming an endpoint like /api/billing/my-bills or similar
  // The backend should automatically associate with the logged-in user via JWT
  const { data } = await api.get<BillDto[]>('/billing/my-bills');
  console.log(`Fetched ${data.length} bills.`);
  return data;
};

export default function UserBillsPage() {
  // Fetch data using React Query
  const { data: bills = [], isLoading, error } = useQuery<BillDto[]>({
    queryKey: ['userBills'],
    queryFn: fetchUserBills,
  });

   const getStatusBadgeVariant = (status: BillDto['status']): 'default' | 'secondary' | 'destructive' | 'outline' => {
     switch (status) {
       case 'PAID': return 'secondary';
       case 'GENERATED':
       case 'SENT': return 'outline'; // Treat GENERATED and SENT as 'Due' visually
       case 'OVERDUE': return 'destructive';
       case 'PARTIALLY_PAID': return 'default'; // Use primary color for partially paid
       default: return 'outline';
     }
   };

   const getDisplayStatus = (status: BillDto['status']): string => {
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

   const formatDateSafe = (dateString: string | undefined | null, formatString: string = 'MMM d, yyyy') => {
      if (!dateString) return 'N/A';
      try {
          const date = parseISO(dateString); // Assumes ISO string (YYYY-MM-DD or with time)
          return isValid(date) ? format(date, formatString) : 'Invalid Date';
      } catch {
          return 'Invalid Date';
      }
   };

   const handleDownloadBill = (billId: string) => {
       // TODO: Implement actual bill download logic (e.g., fetch PDF from API /api/billing/{billId}/pdf)
       alert(`Download functionality for bill ${billId} is not implemented yet.`);
   };

   // --- Loading State ---
   if (isLoading) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold flex items-center gap-2"><FileText className="h-7 w-7"/> Billing History</h1>
         <Card>
           <CardHeader>
             <CardTitle>Your Bills</CardTitle>
             <CardDescription>Loading your billing history...</CardDescription>
           </CardHeader>
           <CardContent>
             <div className="flex justify-center items-center p-10">
               <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
             </div>
           </CardContent>
         </Card>
       </div>
     );
   }

   // --- Error State ---
   if (error) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold flex items-center gap-2"><FileText className="h-7 w-7"/> Billing History</h1>
         <Card className="border-destructive">
           <CardHeader><CardTitle className="text-destructive">Error Loading Bills</CardTitle></CardHeader>
           <CardContent>
             <p>Could not load your billing history. Please try again later.</p>
             <p className="text-sm text-destructive/80 mt-2">Error: {error.message}</p>
           </CardContent>
         </Card>
       </div>
     );
   }

  // --- Success State ---
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
          <FileText className="h-7 w-7"/> Billing History
      </h1>
      <p className="text-muted-foreground">View and download your past electricity bills.</p>

      <Card>
         <CardHeader>
            <CardTitle>Your Bills</CardTitle>
            <CardDescription>A record of your generated electricity bills.</CardDescription>
         </CardHeader>
         <CardContent>
            <div className="rounded-md border">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Billing Period</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Usage (kWh)</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {bills.length > 0 ? (
                    bills.map((bill) => {
                       const displayStatus = getDisplayStatus(bill.status);
                       const isPayable = ['GENERATED', 'SENT', 'OVERDUE', 'PARTIALLY_PAID'].includes(bill.status);
                       const amountDueNum = typeof bill.amountDue === 'string' ? parseFloat(bill.amountDue) : bill.amountDue;
                       const usageNum = typeof bill.usageKwh === 'string' ? parseFloat(bill.usageKwh) : bill.usageKwh;

                       return (
                            <TableRow key={bill.id}>
                                <TableCell>
                                    {formatDateSafe(bill.billPeriodStart, 'MMM d')} - {formatDateSafe(bill.billPeriodEnd, 'MMM d, yyyy')}
                                </TableCell>
                                <TableCell>{formatDateSafe(bill.dueDate)}</TableCell>
                                <TableCell className="font-medium">${amountDueNum.toFixed(2)}</TableCell>
                                <TableCell>{usageNum !== null && !isNaN(usageNum) ? usageNum.toLocaleString() : 'N/A'}</TableCell>
                                <TableCell>
                                    <Badge variant={getStatusBadgeVariant(bill.status)}>{displayStatus}</Badge>
                                    {bill.status === 'PAID' && bill.paymentDate && (
                                        <p className="text-xs text-muted-foreground mt-1">
                                            Paid on {formatDateSafe(bill.paymentDate)}
                                        </p>
                                    )}
                                </TableCell>
                                <TableCell className="text-right space-x-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleDownloadBill(bill.id)}
                                        aria-label={`Download bill for period ending ${formatDateSafe(bill.billPeriodEnd)}`}
                                    >
                                        <Download className="h-4 w-4" />
                                    </Button>
                                     {isPayable && (
                                         <Button asChild size="sm">
                                             <Link href={`/user/payment?billId=${bill.id}&amount=${amountDueNum}`} aria-label={`Pay bill for period ending ${formatDateSafe(bill.billPeriodEnd)}`}>
                                                 <CreditCard className="h-4 w-4" />
                                             </Link>
                                         </Button>
                                     )}
                                </TableCell>
                            </TableRow>
                       );
                     })
                ) : (
                    <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                        No billing history available.
                    </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
            </div>
         </CardContent>
      </Card>
      {/* Add Pagination if bill history is long */}
    </div>
  );
}
