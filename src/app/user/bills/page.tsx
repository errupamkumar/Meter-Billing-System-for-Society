'use client';

import { useState } from 'react';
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
import { FileText, Download, CreditCard } from "lucide-react";
import { format, parseISO } from 'date-fns';
import Link from 'next/link';

// Mock data structure for bills (replace with API call)
interface Bill {
  id: string;
  billPeriodStart: string; // ISO date string
  billPeriodEnd: string; // ISO date string
  billDate: string; // ISO date string (when generated)
  dueDate: string; // ISO date string
  amountDue: number;
  usageKwh: number;
  status: 'Paid' | 'Due' | 'Overdue';
  paymentDate?: string; // ISO date string if paid
}

const mockBills: Bill[] = [
  { id: 'bill1', billPeriodStart: '2024-06-15', billPeriodEnd: '2024-07-15', billDate: '2024-07-18', dueDate: '2024-08-15', amountDue: 45.67, usageKwh: 150, status: 'Due' },
  { id: 'bill2', billPeriodStart: '2024-05-16', billPeriodEnd: '2024-06-15', billDate: '2024-06-18', dueDate: '2024-07-15', amountDue: 51.00, usageKwh: 170, status: 'Paid', paymentDate: '2024-07-10' },
  { id: 'bill3', billPeriodStart: '2024-04-15', billPeriodEnd: '2024-05-16', billDate: '2024-05-19', dueDate: '2024-06-15', amountDue: 51.00, usageKwh: 170, status: 'Paid', paymentDate: '2024-06-12' },
   { id: 'bill4', billPeriodStart: '2024-03-15', billPeriodEnd: '2024-04-15', billDate: '2024-04-18', dueDate: '2024-05-15', amountDue: 48.00, usageKwh: 160, status: 'Paid', paymentDate: '2024-05-10' },
   // Example of an overdue bill
   // { id: 'bill0', billPeriodStart: '2024-07-15', billPeriodEnd: '2024-08-15', billDate: '2024-08-18', dueDate: '2024-09-15', amountDue: 48.50, usageKwh: 162, status: 'Overdue' },
];


export default function UserBillsPage() {
  const [bills] = useState<Bill[]>(mockBills); // Replace with fetched data for the logged-in user

   const getStatusBadgeVariant = (status: Bill['status']): 'default' | 'secondary' | 'destructive' | 'outline' => {
     switch (status) {
       case 'Paid': return 'secondary'; // Using secondary for paid (less prominent than default green)
       case 'Due': return 'outline'; // Default for due
       case 'Overdue': return 'destructive'; // Red for overdue
       default: return 'outline';
     }
   };

   const handleDownloadBill = (billId: string) => {
       // TODO: Implement actual bill download logic (e.g., fetch PDF from API)
       alert(`Download functionality for bill ${billId} is not implemented yet.`);
   };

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
                    bills.map((bill) => (
                    <TableRow key={bill.id}>
                        <TableCell>
                            {format(parseISO(bill.billPeriodStart), 'MMM d, yyyy')} - {format(parseISO(bill.billPeriodEnd), 'MMM d, yyyy')}
                        </TableCell>
                        <TableCell>{format(parseISO(bill.dueDate), 'MMM d, yyyy')}</TableCell>
                        <TableCell className="font-medium">${bill.amountDue.toFixed(2)}</TableCell>
                        <TableCell>{bill.usageKwh.toLocaleString()}</TableCell>
                        <TableCell>
                            <Badge variant={getStatusBadgeVariant(bill.status)}>{bill.status}</Badge>
                            {bill.status === 'Paid' && bill.paymentDate && (
                                <p className="text-xs text-muted-foreground mt-1">
                                    Paid on {format(parseISO(bill.paymentDate), 'MMM d, yyyy')}
                                </p>
                            )}
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDownloadBill(bill.id)}
                                aria-label={`Download bill for period ending ${format(parseISO(bill.billPeriodEnd), 'MMM d, yyyy')}`}
                            >
                                <Download className="h-4 w-4" />
                            </Button>
                             {(bill.status === 'Due' || bill.status === 'Overdue') && (
                                 <Button asChild size="sm">
                                     <Link href="/user/payment" aria-label={`Pay bill for period ending ${format(parseISO(bill.billPeriodEnd), 'MMM d, yyyy')}`}>
                                         <CreditCard className="h-4 w-4" />
                                     </Link>
                                 </Button>
                             )}
                        </TableCell>
                    </TableRow>
                    ))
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
