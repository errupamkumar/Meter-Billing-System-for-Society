'use client';

import { useState, useMemo } from 'react';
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Badge } from "@/components/ui/badge";
import { cn } from '@/lib/utils';
import { format, parseISO, isValid, startOfDay, endOfDay } from 'date-fns';
import { CalendarIcon, Filter, RefreshCw, X, Loader2, Receipt, User, DollarSign } from 'lucide-react';
import type { DateRange } from "react-day-picker";
import type { PaymentDto } from '@/types/dto'; // Import Payment DTO
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Link from 'next/link'; // Import Link for navigation

// --- React Query Functions ---

const fetchPayments = async (params: {
    userId?: string | null; // Filter by resident
    receivedById?: string | null; // Filter by staff/admin who recorded
    billId?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    paymentMode?: string | null;
    page?: number;
    size?: number;
}): Promise<{ content: PaymentDto[], totalElements: number }> => { // Assuming backend returns a Page object
   console.log("Fetching payments with params:", params);
   const queryParams = new URLSearchParams();
   if (params.userId) queryParams.append('userId', params.userId);
   if (params.receivedById) queryParams.append('receivedById', params.receivedById);
   if (params.billId) queryParams.append('billId', params.billId);
   if (params.startDate) queryParams.append('startDate', params.startDate);
   if (params.endDate) queryParams.append('endDate', params.endDate);
   if (params.paymentMode && params.paymentMode !== 'all') queryParams.append('paymentMode', params.paymentMode);
   if (params.page !== undefined) queryParams.append('page', params.page.toString());
   if (params.size !== undefined) queryParams.append('size', params.size.toString());

    // Assuming a generic '/payments' endpoint that supports filtering and pagination
    const { data } = await api.get<{ content: PaymentDto[], totalElements: number }>(`/payments?${queryParams.toString()}`);

    console.log(`Fetched ${data.content.length} payments (Total: ${data.totalElements}).`);
    return data;
};

// TODO: Fetch User lists for filters if needed (residents, staff/admins)
// const fetchUsersForFilter = async (role: 'RESIDENT' | 'STAFF' | 'ADMIN'): Promise<UserDto[]> => { ... };

const paymentModes = ['Cash', 'Cheque', 'Online Gateway', 'Bank Transfer', 'Other']; // Example modes

export default function AdminTransactionsPage() {
  const [filterUserId, setFilterUserId] = useState<string | undefined>(undefined);
  const [filterReceivedById, setFilterReceivedById] = useState<string | undefined>(undefined);
  const [filterBillId, setFilterBillId] = useState<string>('');
  const [filterDateRange, setFilterDateRange] = useState<DateRange | undefined>(undefined);
  const [filterPaymentMode, setFilterPaymentMode] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10); // Default page size

   // --- Filtering Params Memo ---
   const queryParams = useMemo(() => ({
        userId: filterUserId,
        receivedById: filterReceivedById,
        billId: filterBillId || null,
        startDate: filterDateRange?.from ? format(startOfDay(filterDateRange.from), "yyyy-MM-dd'T'HH:mm:ss") : null,
        endDate: filterDateRange?.to ? format(endOfDay(filterDateRange.to), "yyyy-MM-dd'T'HH:mm:ss") : null,
        paymentMode: filterPaymentMode !== 'all' ? filterPaymentMode : null,
        page: currentPage,
        size: pageSize,
    }), [filterUserId, filterReceivedById, filterBillId, filterDateRange, filterPaymentMode, currentPage, pageSize]);


   // --- Data Fetching Query ---
   const { data: paymentData, isLoading, error, refetch } = useQuery({
        queryKey: ['payments', queryParams],
        queryFn: () => fetchPayments(queryParams),
        // keepPreviousData: true, // Consider enabling for smoother pagination/filtering
    });

    const payments = paymentData?.content ?? [];
    const totalElements = paymentData?.totalElements ?? 0;
    const totalPages = Math.ceil(totalElements / pageSize);


   const clearFilters = () => {
       setFilterUserId(undefined);
       setFilterReceivedById(undefined);
       setFilterBillId('');
       setFilterDateRange(undefined);
       setFilterPaymentMode('all');
       setCurrentPage(0); // Reset page
   };

   const handlePageChange = (newPage: number) => {
       if (newPage >= 0 && newPage < totalPages) {
           setCurrentPage(newPage);
       }
   };

   const formatDateSafe = (dateString: string | undefined | null, formatString: string = 'PPp') => {
      if (!dateString) return 'N/A';
      try {
          const date = parseISO(dateString);
          return isValid(date) ? format(date, formatString) : 'Invalid Date';
      } catch {
          return 'Invalid Date';
      }
   };

   return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2"><Receipt /> Transaction History</h1>
      <p className="text-muted-foreground">View all recorded payment transactions.</p>

       {/* Filters Section */}
      <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2"><Filter className="h-5 w-5"/> Filters</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* TODO: Replace with Select dropdowns populated by user data */}
            <Input
                placeholder="Filter by Resident ID..."
                value={filterUserId || ''}
                onChange={(e) => setFilterUserId(e.target.value || undefined)}
            />
            <Input
                placeholder="Filter by Staff/Admin ID..."
                value={filterReceivedById || ''}
                onChange={(e) => setFilterReceivedById(e.target.value || undefined)}
            />
            <Input
                placeholder="Filter by Bill ID..."
                value={filterBillId}
                onChange={(e) => setFilterBillId(e.target.value)}
            />

            <Select value={filterPaymentMode} onValueChange={setFilterPaymentMode}>
                <SelectTrigger> <SelectValue placeholder="Filter by Payment Mode" /> </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Modes</SelectItem>
                    {paymentModes.map(mode => (
                        <SelectItem key={mode} value={mode}>{mode}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

             <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !filterDateRange && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {filterDateRange?.from ? (
                      filterDateRange.to ? (
                        <>
                          {format(filterDateRange.from, "LLL dd, y")} -{" "}
                          {format(filterDateRange.to, "LLL dd, y")}
                        </>
                      ) : (
                        format(filterDateRange.from, "LLL dd, y")
                      )
                    ) : (
                      <span>Filter by Date Range</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={filterDateRange?.from}
                    selected={filterDateRange}
                    onSelect={setFilterDateRange}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>

            <div className="flex items-center gap-2 lg:col-start-4">
                 <Button variant="ghost" onClick={clearFilters} className="text-muted-foreground w-full md:w-auto">
                    <X className="mr-2 h-4 w-4"/> Clear Filters
                  </Button>
                 <Button onClick={() => refetch()} disabled={isLoading} className="w-full md:w-auto">
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />} Apply
                 </Button>
            </div>
        </CardContent>
      </Card>


      {/* Transactions Table */}
      <div className="rounded-md border">
         {isLoading ? (
             <div className="p-4 text-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin inline mr-2" /> Loading transactions...</div>
         ) : error ? (
             <div className="p-4 text-center text-destructive">Error loading transactions. Please try adjusting filters or try again later.</div>
         ) : (
            <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Resident</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Mode</TableHead>
                    <TableHead>Bill ID</TableHead>
                    <TableHead>Reference/Notes</TableHead>
                    <TableHead>Recorded By</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {payments.length > 0 ? (
                    payments.map((payment) => (
                        <TableRow key={payment.id}>
                            <TableCell>{formatDateSafe(payment.paymentDate)}</TableCell>
                            <TableCell className="flex items-center gap-1">
                               <User className="h-3 w-3 text-muted-foreground" />
                               {payment.userName || payment.userId}
                            </TableCell>
                            <TableCell className="font-medium">
                                <DollarSign className="inline h-3 w-3 mr-0.5" />
                                {typeof payment.amountPaid === 'string' ? parseFloat(payment.amountPaid).toFixed(2) : payment.amountPaid.toFixed(2)}
                            </TableCell>
                            <TableCell>
                                <Badge variant="secondary">{payment.paymentMode}</Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                               <Link href={`/admin/bills/${payment.billId}`} className="hover:underline text-primary"> {/* Assuming bill details page exists */}
                                  {payment.billId}
                               </Link>
                            </TableCell>
                            <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                               {payment.transactionId ? `Ref: ${payment.transactionId}` : ''}
                               {payment.transactionId && payment.notes ? ' | ' : ''}
                               {payment.notes || (!payment.transactionId ? '-' : '')}
                           </TableCell>
                           <TableCell>{payment.receivedByUserName || payment.receivedByUserId || 'System'}</TableCell>
                        </TableRow>
                    ))
                    ) : (
                    <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center">
                            No transactions found matching your filters.
                        </TableCell>
                    </TableRow>
                    )}
                </TableBody>
            </Table>
         )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
          <div className="flex items-center justify-end space-x-2 py-4">
             <span className="text-sm text-muted-foreground">
                Page {currentPage + 1} of {totalPages} ({totalElements} items)
             </span>
              <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 0 || isLoading}
              >
                  Previous
              </Button>
              <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages - 1 || isLoading}
              >
                  Next
              </Button>
          </div>
      )}
    </div>
  );
}
