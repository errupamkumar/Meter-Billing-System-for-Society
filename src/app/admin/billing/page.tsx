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
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/hooks/use-toast';
import { useState } from 'react';
import { Save, FileText, Activity, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

// Schema specific to Billing Config (could reuse/extend settingsSchema if identical)
const billingConfigSchema = z.object({
  billingRatePerKwh: z.coerce
    .number()
    .positive({ message: 'Billing rate must be positive.' })
    .min(0.01, { message: 'Billing rate must be at least $0.01.' }),
  lateFeePercentage: z.coerce
    .number()
    .min(0, { message: 'Late fee cannot be negative.' })
    .max(100, { message: 'Late fee cannot exceed 100%.' }),
  billingCycleDay: z.coerce
    .number()
    .int()
    .min(1, { message: 'Day must be between 1 and 28.' })
    .max(28, { message: 'Day must be between 1 and 28.' }),
  autoBillGeneration: z.boolean().default(false),
  sendBillNotifications: z.boolean().default(true), // New field
});

type BillingConfigFormValues = z.infer<typeof billingConfigSchema>;

// Mock function to save billing config (replace with API call)
const saveBillingConfig = async (values: BillingConfigFormValues): Promise<boolean> => {
  console.log('Saving billing config:', values);
  await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API delay
  return true; // Assume success
}

// Mock function to fetch current billing config (replace with API call)
const fetchCurrentBillingConfig = async (): Promise<BillingConfigFormValues> => {
   console.log('Fetching billing config...');
   await new Promise(resolve => setTimeout(resolve, 1000));
   return {
     billingRatePerKwh: 0.15,
     lateFeePercentage: 5,
     billingCycleDay: 25,
     autoBillGeneration: true,
     sendBillNotifications: true,
   };
}

export default function AdminBillingConfigPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);

  const form = useForm<BillingConfigFormValues>({
    resolver: zodResolver(billingConfigSchema),
    defaultValues: {
        billingRatePerKwh: 0,
        lateFeePercentage: 0,
        billingCycleDay: 1,
        autoBillGeneration: false,
        sendBillNotifications: true,
    }
  });

  // Fetch config on mount
  useState(() => {
    async function loadConfig() {
      try {
        const currentConfig = await fetchCurrentBillingConfig();
        form.reset(currentConfig);
      } catch (error) {
        console.error("Failed to fetch billing config:", error);
        toast({ title: "Error Loading Config", variant: "destructive" });
      } finally {
         setIsFetching(false);
      }
    }
    loadConfig();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = async (values: BillingConfigFormValues) => {
    setIsLoading(true);
    try {
      const success = await saveBillingConfig(values);
      if (success) {
        toast({ title: 'Billing Configuration Saved' });
      } else {
         throw new Error("Failed to save config");
      }
    } catch (error) {
      console.error("Failed to save config:", error);
      toast({ title: 'Error Saving Configuration', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold">Billing Configuration</h1>
         <Card>
           <CardHeader>
             <CardTitle>Loading Configuration...</CardTitle>
           </CardHeader>
           <CardContent>
             <div className="h-10 w-full animate-pulse rounded bg-muted"></div>
           </CardContent>
         </Card>
       </div>
     );
   }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Billing Configuration</h1>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Rates and Fees</CardTitle>
              <CardDescription>Define the core billing parameters.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="billingRatePerKwh"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Billing Rate (per kWh)</FormLabel>
                    <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                    <FormDescription>Cost per kilowatt-hour.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lateFeePercentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Late Fee (%)</FormLabel>
                    <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                     <FormDescription>Penalty for late payments (0 for none).</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Billing Cycle & Automation</CardTitle>
              <CardDescription>Control when and how bills are generated.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <FormField
                control={form.control}
                name="billingCycleDay"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Billing Cycle Day</FormLabel>
                    <FormControl><Input type="number" min="1" max="28" {...field} /></FormControl>
                     <FormDescription>Day of the month for bill generation (1-28).</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="autoBillGeneration"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Automatic Bill Generation</FormLabel>
                       <FormDescription>Enable automatic generation on the cycle day.</FormDescription>
                    </div>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="sendBillNotifications"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Send Bill Notifications</FormLabel>
                       <FormDescription>Notify residents when a new bill is available.</FormDescription>
                    </div>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )}
              />
               {/* Placeholder for Manual Bill Generation Trigger */}
               {!form.watch("autoBillGeneration") && (
                   <Card className="mt-6">
                    <CardHeader>
                        <CardTitle>Manual Actions</CardTitle>
                        <CardDescription>Trigger billing processes manually if needed.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button type="button" variant="secondary" onClick={() => toast({ title: "Manual Trigger (Not Implemented)", description: "Functionality to generate bills manually would go here." })}>
                            <Activity className="mr-2 h-4 w-4"/> Generate Bills Manually Now
                        </Button>
                    </CardContent>
                   </Card>
               )}

            </CardContent>
          </Card>

          <div className="flex gap-2">
             <Button type="submit" disabled={isLoading}>
                {isLoading ? "Saving..." : <><Save className="mr-2 h-4 w-4"/> Save Billing Config</>}
             </Button>
              <Button variant="outline" asChild>
                <Link href="/admin/dashboard">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                </Link>
             </Button>
          </div>

        </form>
      </Form>
    </div>
  );
}
