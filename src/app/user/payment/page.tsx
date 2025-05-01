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
import { useState } from 'react';
import { CreditCard, Lock, Loader2, ArrowLeft } from 'lucide-react';
import { processPayment, type PaymentInfo, type PaymentResult } from '@/services/payment'; // Import mock service
import Link from 'next/link';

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
  // Amount should ideally be fetched or confirmed, not directly entered by user here for bill payment
  // amount: z.coerce.number().positive({ message: "Amount must be positive." }),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

// Mock data for current bill (replace with actual fetch)
const mockBill = {
  amountDue: 45.67,
  dueDate: "2024-08-15",
  billId: "BILL-2024-07-XYZ",
};


export default function UserPaymentPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);
  const [billDetails] = useState(mockBill); // Replace with fetched data

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      cardNumber: '',
      expiryDate: '',
      cvc: '',
      cardholderName: '',
      // amount: billDetails.amountDue, // Pre-fill amount
    },
  });

  const onSubmit = async (values: PaymentFormValues) => {
    setIsLoading(true);
    setPaymentResult(null);

    const paymentInfo: PaymentInfo = {
      amount: billDetails.amountDue,
      currency: 'USD', // Assuming USD
      paymentMethod: 'Credit Card', // Based on form
      // Include more details like bill ID, user ID, etc.
      // paymentMethodDetails: values, // Send card details securely (requires proper handling!)
    };

    // --- WARNING ---
    // NEVER handle raw credit card details directly in your frontend like this in production.
    // Use a secure payment gateway provider (Stripe, Braintree, etc.) and their SDKs/Elements.
    // The `processPayment` function here is a MOCK and does NOT securely handle payments.
    // The card details should be tokenized by the payment provider on the client-side
    // and only the token sent to your backend.
    // --- --- --- ---

    try {
      console.log("Processing payment for:", paymentInfo); // Log without sensitive details
      const result = await processPayment(paymentInfo); // Call the mock service
      setPaymentResult(result);

      if (result.success) {
        toast({
          title: 'Payment Successful',
          description: `Transaction ID: ${result.transactionId}. Your payment of $${billDetails.amountDue.toFixed(2)} was processed.`,
        });
        // Optionally redirect or update UI state
        // form.reset(); // Don't reset sensitive fields automatically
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

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Make a Payment</h1>

      <Card className="max-w-lg mx-auto">
         <CardHeader>
            <CardTitle>Pay Your Bill</CardTitle>
            <CardDescription>
              Securely pay your outstanding balance of <span className="font-semibold">${billDetails.amountDue.toFixed(2)}</span>.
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
                        <span>Pay ${billDetails.amountDue.toFixed(2)}</span>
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
