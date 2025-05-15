// @ts-nocheck
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { useState, useEffect, Suspense, useMemo } from 'react';
import { CreditCard, Lock, Loader2, ArrowLeft, History, FileText, DollarSign } from 'lucide-react';
import { processPayment, type PaymentInfo, type PaymentResult } from '@/services/payment'; // Import mock service
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import type { BillDto, PaymentDto } from '@/types/dto';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format, parseISO, isValid } from 'date-fns';

// More robust schema for payment details
const paymentSchema = z.object({
  cardNumber: z.string()
    .min(13, { message: "Card number must be between 13 and 19 digits." })
    .max(19, { message: "Card number must be between 13 and 19 digits." })
    .regex(/^\d+$/, { message: "Card number must contain only digits." }),
  expiryDate: z.string()
    .length(5, { message: "Expiry date must be in MM/YY format." })
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, { message: "Invalid expiry date format (MM/YY)." }),
  cvc: z.string()
    .min(3, { message: "CVC must be 3 or 4 digits." })
    .max(4, { message: "CVC must be 3 or 4 digits." })
    .regex(/^\d+$/, { message: "CVC must contain only digits." }),
  cardholderName: z.string().min(1, { message: "Cardholder name is required." }),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

const fetchUserBills = async (): Promise<BillDto[]> => {
  const { data } = await api.get<BillDto[]>('/billing/my-bills');
  return data;
};

const fetchUserPayments = async (): Promise<PaymentDto[]> => {
  const { data } = await api.get<PaymentDto[]>('/payments/my-payments'); // Assuming this endpoint returns all user payments
  return data;
};


function Loading() {
  return (
    <div className="space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">Loading payment information...</p>
    </div>
  );
}

function PaymentPageContent() {
  const searchParams = useSearchParams();
  const queryBillId = searchParams.get('billId');
  const queryAmountParam = searchParams.get('amount');

  const [isLoadingPaymentProcessing, setIsLoadingPaymentProcessing] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);
  const [activeBillToPay, setActiveBillToPay] = useState<BillDto | null>(null);


  const { data: userBills, isLoading: isLoadingBills, error: billsError } = useQuery<BillDto[]>({
    queryKey: ['userBillsForPayment'],
    queryFn: fetchUserBills,
  });

  const { data: userPayments, isLoading: isLoadingPayments, error: paymentsError } = useQuery<PaymentDto[]>({
    queryKey: ['userPaymentsHistory'],
    queryFn: fetchUserPayments,
  });

  useEffect(() => {
    if (isLoadingBills || !userBills) return;

    let billToPay: BillDto | null = null;

    if (queryBillId && queryAmountParam) {
      billToPay = userBills.find(bill => bill.id === queryBillId) || null;
      if (billToPay && parseFloat(billToPay.amountDue.toString()) !== parseFloat(queryAmountParam)) {
        // Amount mismatch, possibly outdated link. Prioritize bill from DB.
        console.warn("Amount in query param mismatches bill amount. Using amount from database.");
      }
    } else {
      // Find the most recent bill that is not fully PAID
      const pendingBills = userBills.filter(
        bill => bill.status !== 'PAID' && bill.status !== 'CANCELLED' && bill.status !== 'DRAFT'
      );
      if (pendingBills.length > 0) {
        // Sort by due date descending (most recent due first), then by bill date
        pendingBills.sort((a, b) => {
            const dateA = parseISO(a.dueDate).getTime();
            const dateB = parseISO(b.dueDate).getTime();
            if (dateB !== dateA) return dateB - dateA;
            return parseISO(b.billDate).getTime() - parseISO(a.billDate).getTime();
        });
        billToPay = pendingBills[0];
      }
    }
    setActiveBillToPay(billToPay);

    if (!billToPay && !queryBillId) {
        // This case is handled by the render logic (No outstanding bills)
    } else if (!billToPay && queryBillId) {
        toast({
            title: "Bill Not Found",
            description: `Bill with ID ${queryBillId} was not found or is not payable.`,
            variant: "destructive"
        });
    }

  }, [queryBillId, queryAmountParam, userBills, isLoadingBills]);

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      cardNumber: '',
      expiryDate: '',
      cvc: '',
      cardholderName: '',
    },
  });

  const onSubmit = async (values: PaymentFormValues) => {
    if (!activeBillToPay) return;

    setIsLoadingPaymentProcessing(true);
    setPaymentResult(null);

    const paymentInfo: PaymentInfo = {
      amount: parseFloat(activeBillToPay.amountDue.toString()),
      currency: 'USD',
      paymentMethod: 'Credit Card',
      // metadata: { billId: activeBillToPay.id }, // If backend needs billId in payment processing
    };

    try {
      const result = await processPayment(paymentInfo);
      setPaymentResult(result);

      if (result.success) {
        toast({
          title: 'Payment Successful',
          description: `Transaction ID: ${result.transactionId}. Your payment of $${parseFloat(activeBillToPay.amountDue.toString()).toFixed(2)} was processed.`,
        });
        // TODO: Potentially call backend to record this payment against the bill
        // For example: await api.post(`/payments/record`, { billId: activeBillToPay.id, amountPaid: activeBillToPay.amountDue, ... });
        // queryClient.invalidateQueries(['userBillsForPayment']);
        // queryClient.invalidateQueries(['userPaymentsHistory']);
      } else {
        toast({
          title: 'Payment Failed',
          description: result.errorMessage || 'Could not process payment.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Payment Error',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
      setPaymentResult({ success: false, errorMessage: 'An unexpected error occurred.' });
    } finally {
      setIsLoadingPaymentProcessing(false);
    }
  };

  const lastFivePayments = useMemo(() => {
    if (!userPayments) return [];
    return userPayments
      .sort((a, b) => parseISO(b.paymentDate).getTime() - parseISO(a.paymentDate).getTime())
      .slice(0, 5);
  }, [userPayments]);

  const formatDateSafe = (dateString: string | undefined | null, formatString: string = 'PPp') => {
      if (!dateString) return 'N/A';
      try {
          const date = parseISO(dateString);
          return isValid(date) ? format(date, formatString) : 'Invalid Date';
      } catch {
          return 'Invalid Date';
      }
  };


  if (isLoadingBills || isLoadingPayments) {
    return <Loading />;
  }
  
  if (billsError || paymentsError) {
      return (
          <Card className="max-w-lg mx-auto border-destructive">
              <CardHeader><CardTitle className="text-destructive">Error</CardTitle></CardHeader>
              <CardContent>
                  <p>Could not load payment information. Please try again later.</p>
                  <p className="text-sm text-destructive/80 mt-2">
                      {billsError?.message || paymentsError?.message}
                  </p>
              </CardContent>
          </Card>
      );
  }


  return (
    <>
      {activeBillToPay ? (
        <Card className="max-w-lg mx-auto">
          <CardHeader>
            <CardTitle>Pay Your Bill</CardTitle>
            <CardDescription>
              Securely pay your outstanding balance of <span className="font-semibold">${parseFloat(activeBillToPay.amountDue.toString()).toFixed(2)}</span> for Bill #{activeBillToPay.billNumber || activeBillToPay.id}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {paymentResult && paymentResult.success ? (
              <div className="rounded-md border border-green-500 bg-green-50 p-4 text-center">
                <h3 className="text-lg font-semibold text-green-700">Payment Successful!</h3>
                <p className="text-sm text-green-600 mt-1">Transaction ID: {paymentResult.transactionId}</p>
                <p className="text-sm text-green-600">Thank you for your payment.</p>
                <Button variant="link" asChild className="mt-2">
                  <Link href="/user/dashboard">Back to Dashboard</Link>
                </Button>
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  {paymentResult && !paymentResult.success && (
                    <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-center text-sm text-destructive">
                      {paymentResult.errorMessage || "Payment failed. Please try again."}
                    </div>
                  )}
                  <div className="rounded-md border border-dashed p-6 text-center text-muted-foreground">
                    <Lock className="mx-auto h-8 w-8 mb-2" />
                    <p className="font-semibold mb-1">Secure Payment Area</p>
                    <p className="text-xs">
                      In a real application, a secure payment form (e.g., Stripe Elements) would replace the fields below. Do not enter real credit card details here.
                    </p>
                  </div>
                  <FormField control={form.control} name="cardholderName" render={({ field }) => (
                    <FormItem><FormLabel>Cardholder Name</FormLabel><FormControl><Input placeholder="Name as on card" {...field} autoComplete="cc-name" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="cardNumber" render={({ field }) => (
                    <FormItem><FormLabel>Card Number</FormLabel><FormControl><Input placeholder="•••• •••• •••• ••••" {...field} autoComplete="cc-number" inputMode="numeric" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="expiryDate" render={({ field }) => (
                      <FormItem><FormLabel>Expiry (MM/YY)</FormLabel><FormControl><Input placeholder="MM/YY" {...field} autoComplete="cc-exp" inputMode="numeric" /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="cvc" render={({ field }) => (
                      <FormItem><FormLabel>CVC</FormLabel><FormControl><Input placeholder="123" {...field} autoComplete="cc-csc" inputMode="numeric" /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" disabled={isLoadingPaymentProcessing}>
                      {isLoadingPaymentProcessing ? (<div className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /><span>Processing...</span></div>)
                                            : (<div className="flex items-center gap-2"><CreditCard /><span>Pay ${parseFloat(activeBillToPay.amountDue.toString()).toFixed(2)}</span></div>)}
                    </Button>
                    <Button variant="outline" asChild><Link href="/user/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Back</Link></Button>
                  </div>
                </form>
              </Form>
            )}
          </CardContent>
          <CardFooter className="text-center text-xs text-muted-foreground">
            <Lock className="inline-block h-3 w-3 mr-1"/> Payments are processed securely. (Mock Implementation)
          </CardFooter>
        </Card>
      ) : (
        <Card className="max-w-lg mx-auto">
          <CardHeader>
            <CardTitle>Make a Payment</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">You have no outstanding bills to pay at the moment.</p>
            <Button variant="outline" asChild className="mt-4">
              <Link href="/user/bills">View Billing History</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><History className="h-5 w-5"/> Recent Payments</CardTitle>
          <CardDescription>Your last five payment transactions.</CardDescription>
        </CardHeader>
        <CardContent>
          {lastFivePayments.length > 0 ? (
            <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Bill No.</TableHead>
                  <TableHead>Mode</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lastFivePayments.map(payment => (
                  <TableRow key={payment.id}>
                    <TableCell>{formatDateSafe(payment.paymentDate, 'MMM d, yyyy')}</TableCell>
                    <TableCell className="font-medium"><DollarSign className="inline h-3.5 w-3.5 mr-1 text-muted-foreground"/>{parseFloat(payment.amountPaid.toString()).toFixed(2)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                        {/* Assuming bill object is not nested in PaymentDto, use billId */}
                       <Link href={`/user/bills?highlight=${payment.billId}`} className="hover:underline text-primary">
                         {payment.billId.substring(0, 8)}...
                       </Link>
                    </TableCell>
                    <TableCell><Badge variant="secondary">{payment.paymentMode || 'N/A'}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          ) : (
            <p className="text-muted-foreground text-center">No payment history found.</p>
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default function UserPaymentPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Make a Payment</h1>
      <Suspense fallback={<Loading />}>
        <PaymentPageContent />
      </Suspense>
    </div>
  );
}

