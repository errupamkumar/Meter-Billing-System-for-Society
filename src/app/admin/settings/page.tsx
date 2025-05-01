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
import { Save, ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

const settingsSchema = z.object({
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
    .max(28, { message: 'Day must be between 1 and 28.' }), // Simplification, avoid end-of-month issues
  autoBillGeneration: z.boolean().default(false),
  paymentGatewayEnabled: z.boolean().default(false),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

// Mock function to save settings (replace with actual API call)
const saveSettings = async (values: SettingsFormValues): Promise<boolean> => {
  console.log('Saving settings:', values);
  await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API delay
  // Assume success for now
  return true;
}

// Mock function to fetch current settings (replace with actual API call)
const fetchCurrentSettings = async (): Promise<SettingsFormValues> => {
   console.log('Fetching settings...');
   await new Promise(resolve => setTimeout(resolve, 1000));
   // Return mock data
   return {
     billingRatePerKwh: 0.15,
     lateFeePercentage: 5,
     billingCycleDay: 25,
     autoBillGeneration: true,
     paymentGatewayEnabled: true,
   };
}


export default function AdminSettingsPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true); // State for initial fetch

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { // Set initial defaults or fetch them
        billingRatePerKwh: 0,
        lateFeePercentage: 0,
        billingCycleDay: 1,
        autoBillGeneration: false,
        paymentGatewayEnabled: false,
    }
  });

   // Fetch settings on component mount
  useState(() => {
    async function loadSettings() {
      try {
        const currentSettings = await fetchCurrentSettings();
        form.reset(currentSettings); // Populate form with fetched data
      } catch (error) {
        console.error("Failed to fetch settings:", error);
        toast({
          title: "Error Fetching Settings",
          description: "Could not load current settings. Please try again.",
          variant: "destructive",
        });
      } finally {
         setIsFetching(false);
      }
    }
    loadSettings();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array ensures this runs only once


  const onSubmit = async (values: SettingsFormValues) => {
    setIsLoading(true);
    try {
      const success = await saveSettings(values);
      if (success) {
        toast({
          title: 'Settings Saved',
          description: 'Application settings have been updated successfully.',
        });
      } else {
         throw new Error("Failed to save settings");
      }
    } catch (error) {
      console.error("Failed to save settings:", error);
      toast({
        title: 'Error Saving Settings',
        description: 'Could not update settings. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold">Application Settings</h1>
         <Card>
           <CardHeader>
             <CardTitle>Loading Settings...</CardTitle>
             <CardDescription>Please wait while we fetch the current configuration.</CardDescription>
           </CardHeader>
           <CardContent>
             {/* Add Skeleton loaders here if desired */}
             <div className="h-10 w-full animate-pulse rounded bg-muted"></div>
             <div className="mt-4 h-10 w-full animate-pulse rounded bg-muted"></div>
             <div className="mt-4 h-10 w-full animate-pulse rounded bg-muted"></div>
           </CardContent>
         </Card>
       </div>
     );
   }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Application Settings</h1>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Billing Configuration</CardTitle>
              <CardDescription>
                Set up how billing is calculated and processed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="billingRatePerKwh"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Billing Rate (per kWh)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="e.g., 0.15" {...field} />
                    </FormControl>
                    <FormDescription>
                      The cost charged for each kilowatt-hour consumed.
                    </FormDescription>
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
                    <FormControl>
                      <Input type="number" step="0.1" placeholder="e.g., 5" {...field} />
                    </FormControl>
                    <FormDescription>
                      Percentage added to the bill if paid after the due date. Set to 0 for no late fee.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="billingCycleDay"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Billing Cycle Day</FormLabel>
                    <FormControl>
                      <Input type="number" min="1" max="28" placeholder="e.g., 25" {...field} />
                    </FormControl>
                    <FormDescription>
                      The day of the month when bills are generated (1-28).
                    </FormDescription>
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
                      <FormDescription>
                        Enable to automatically generate bills on the cycle day.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment Gateway</CardTitle>
              <CardDescription>
                Configure online payment options for residents.
              </CardDescription>
            </CardHeader>
            <CardContent>
               <FormField
                control={form.control}
                name="paymentGatewayEnabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Enable Online Payments</FormLabel>
                      <FormDescription>
                        Allow residents to pay their bills through the portal.
                        (Requires separate gateway integration)
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        // Add aria-describedby for accessibility if needed
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              {/* Placeholder for actual payment gateway settings */}
              {form.watch("paymentGatewayEnabled") && (
                 <div className="mt-4 rounded-md border border-dashed p-4 text-center text-muted-foreground">
                   Payment Gateway Integration Settings (Coming Soon)
                 </div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                </div>
                ) : (
                <div className="flex items-center gap-2">
                    <Save />
                    <span>Save Settings</span>
                </div>
                )}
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
