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
import { useState, useEffect } from 'react';
import { CreditCard, Lock, Loader2, ArrowLeft } from 'lucide-react';
import { processPayment, type PaymentInfo, type PaymentResult } from '@/services/payment'; // Import mock service
import Link from 'next/link';
import { useSearchParams } from 'next/navigation'; // Import useSearchParams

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

export default function UserPaymentPage() {
  const searchParams = useSearchParams();
  const billId = searchParams.get('billId');
  const amountParam = searchParams.get('amount');
  const amountDue = amountParam ? parseFloat(amountParam) : null;

  const [isLoading, setIsLoading] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);

  // TODO: Optionally fetch full bill details using billId if more info is needed
  // const { data: billDetails, isLoading: isLoadingBill } = useQuery({ ... });

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      cardNumber: '',
      expiryDate: '',
      cvc: '',
      cardholderName: '',
    },
  });

  useEffect(() => {
    if (!billId || amountDue === null || isNaN(amountDue)) {
        toast({
            title: "Missing Payment Information",
            description: "Could not load bill details for payment. Please navigate from the bills page.",
            variant: "destructive"
        });
        // Optionally redirect back
        // router.push('/user/bills');
    }
  }, [billId, amountDue]);


  const onSubmit = async (values: PaymentFormValues) => {
    if (amountDue === null) return; // Should not happen if validation is correct

    setIsLoading(true);
    setPaymentResult(null);

    const paymentInfo: PaymentInfo = {
      amount: amountDue,
      currency: 'USD', // Assuming USD - Fetch currency from backend/settings if needed
      paymentMethod: 'Credit Card', // Based on form
      // Include billId for backend processing
      // metadata: { billId: billId },
    };

    // --- WARNING ---
    // As before, DO NOT handle raw credit card details like this in production.
    // Use a secure payment gateway.
    // --- --- --- ---

    try {
      console.log("Processing payment for:", paymentInfo); // Log without sensitive details
      const result = await processPayment(paymentInfo); // Call the mock service
      setPaymentResult(result);

      if (result.success) {
        toast({
          title: 'Payment Successful',
          description: `Transaction ID: ${result.transactionId}. Your payment of $${amountDue.toFixed(2)} was processed.`,
        });
      } else {
        toast({
          title: 'Payment Failed',
          description: result.errorMessage || 'Could not process payment. Please check your details or try again later.',
          variant: 'destructive',
        });
      }
    } catch (error) {
       console.error("Payment processing error:", error);
      toast({
        title: 'Payment Error',
        description: 'An unexpected error occurred during payment processing.',
        variant: 'destructive',
      });
       setPaymentResult({ success: false, errorMessage: 'An unexpected error occurred.' });
    } finally {
      setIsLoading(false);
    }
  };

  if (!billId || amountDue === null || isNaN(amountDue)) {
     // Display a message or redirect if bill info is missing
     return (
         <div className="space-y-6">
             <h1 className="text-3xl font-bold">Make a Payment</h1>
             <Card className="max-w-lg mx-auto border-destructive">
                 <CardHeader>
                     <CardTitle className="text-destructive">Invalid Payment Request</CardTitle>
                 </CardHeader>
                 <CardContent>
                     <p>Bill information is missing or invalid. Please initiate payment from the 'View Bills' page.</p>
                     <Button variant="outline" asChild className="mt-4">
                         <Link href="/user/bills">Go to Bills</Link>
                     </Button>
                 </CardContent>
             </Card>
         </div>
     );
   }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Make a Payment</h1>

      <Card className="max-w-lg mx-auto">
         <CardHeader>
            <CardTitle>Pay Your Bill</CardTitle>
            <CardDescription>
              Securely pay your outstanding balance of <span className="font-semibold">${amountDue.toFixed(2)}</span> for Bill #{billId}.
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

                 {/* --- Placeholder for Secure Payment Element --- */}
                 <div className="rounded-md border border-dashed p-6 text-center text-muted-foreground">
                     <Lock className="mx-auto h-8 w-8 mb-2" />
                     <p className="font-semibold mb-1">Secure Payment Area</p>
                     <p className="text-xs">
                         In a real application, a secure payment form (e.g., Stripe Elements) would replace the fields below.
                         Do not enter real credit card details here.
                     </p>
                 </div>
                 {/* --- End Placeholder --- */}


                 <FormField
                   control={form.control}
                   name="cardholderName"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Cardholder Name</FormLabel>
                       <FormControl>
                         <Input placeholder="Name as on card" {...field} autoComplete="cc-name" />
                       </FormControl>
                       <FormMessage />
                     </FormItem>
                   )}
                 />
                 <FormField
                   control={form.control}
                   name="cardNumber"
                   render={({ field }) => (
                     <FormItem>
                       <FormLabel>Card Number</FormLabel>
                       <FormControl>
                         <Input placeholder="•••• •••• •••• ••••" {...field} autoComplete="cc-number" inputMode="numeric" />
                       </FormControl>
                       <FormMessage />
                     </FormItem>
                   )}
                 />
                 <div className="grid grid-cols-2 gap-4">
                   <FormField
                     control={form.control}
                     name="expiryDate"
                     render={({ field }) => (
                       <FormItem>
                         <FormLabel>Expiry (MM/YY)</FormLabel>
                         <FormControl>
                           <Input placeholder="MM/YY" {...field} autoComplete="cc-exp" inputMode="numeric" />
                         </FormControl>
                         <FormMessage />
                       </FormItem>
                     )}
                   />
                   <FormField
                     control={form.control}
                     name="cvc"
                     render={({ field }) => (
                       <FormItem>
                         <FormLabel>CVC</FormLabel>
                         <FormControl>
                           <Input placeholder="123" {...field} autoComplete="cc-csc" inputMode="numeric" />
                         </FormControl>
                         <FormMessage />
                       </FormItem>
                     )}
                   />
                 </div>

                <div className="flex gap-2">
                    <Button type="submit" disabled={isLoading}>
                    {isLoading ? (
                        <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Processing Payment...</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                        <CreditCard />
                        <span>Pay ${amountDue.toFixed(2)}</span>
                        </div>
                    )}
                    </Button>
                     <Button variant="outline" asChild>
                        <Link href="/user/dashboard">
                            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                        </Link>
                    </Button>
                </div>
               </form>
             </Form>
           )}
        </CardContent>
         <CardFooter className="text-center text-xs text-muted-foreground">
              <Lock className="inline-block h-3 w-3 mr-1"/> Payments are processed securely. (Mock Implementation)
          </CardFooter>
      </Card>
    </div>
  );
}
