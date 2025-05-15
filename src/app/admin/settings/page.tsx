// @ts-nocheck
'use client';
import { api } from '@/lib/api';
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
import { useState, useEffect } from 'react'; // Import useEffect
import { Save, ArrowLeft, Loader2, Settings, Percent, Ban, Zap } from 'lucide-react';
import Link from 'next/link';

// Schema for Global Billing Settings
const globalSettingsSchema = z.object({
  gstRate: z.coerce
    .number()
    .min(0, { message: 'GST rate cannot be negative.' })
    .max(100, { message: 'GST rate cannot exceed 100%.' }),
  
  electricityRate: z.coerce
    .number()
    .min(0, { message: 'Electricity rate cannot be negative.' }),

  lateFeePercentage: z.coerce
    .number()
    .min(0, { message: 'Late fee cannot be negative.' })
    .max(100, { message: 'Late fee cannot exceed 100%.' }),
  // Add other global settings if needed, e.g., default payment terms, currency
  paymentGatewayEnabled: z.boolean().default(false), // Kept from previous version
   // Removed unit-specific items like billingRatePerKwh, billingCycleDay, autoBillGeneration
});

type GlobalSettingsFormValues = z.infer<typeof globalSettingsSchema>;

// --- Mock API Calls (Replace with actual API) ---

// Interface for the shape of fetched global settings
interface GlobalBillingSettings {
  gstRate: number;
  lateFeePercentage: number;
  paymentGatewayEnabled: boolean;
  electricityRate: number;
  // other settings...
}

// Mock function to save global settings
// const saveGlobalSettings = async (values: GlobalSettingsFormValues): Promise<boolean> => {
//   console.log('Saving global settings:', values);
//   await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API delay
//   return true; // Assume success
// }

const fetchCurrentGlobalSettings = async (): Promise<GlobalBillingSettings> => {
  console.log('Fetching global settings...');
  const { data } = await api.get<GlobalBillingSettings>('/settings/global');
  return data;
}


// Mock function to fetch current global settings
// const fetchCurrentGlobalSettings = async (): Promise<GlobalBillingSettings> => {
//    console.log('Fetching global settings...');
//    await new Promise(resolve => setTimeout(resolve, 1000));
//    // Return mock data consistent with the interface
//    return {
//      gstRate: 18, // Example GST Rate
//      lateFeePercentage: 5,
//      paymentGatewayEnabled: true,
//      electricityRate: 7.5, // Example Electricity Rate
//    };
// }

const saveGlobalSettings = async (values: GlobalSettingsFormValues): Promise<void> => {
  console.log('Saving global settings:', values);
  await api.put('/settings/global', values);
}


export default function AdminSettingsPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);

  const form = useForm<GlobalSettingsFormValues>({
    resolver: zodResolver(globalSettingsSchema),
    defaultValues: {
        gstRate: 0,
        lateFeePercentage: 0,
        paymentGatewayEnabled: false,
    }
  });

   // Fetch settings on component mount
  useEffect(() => {
    async function loadSettings() {
      setIsFetching(true);
      try {
        const currentSettings = await fetchCurrentGlobalSettings();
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


  const onSubmit = async (values: GlobalSettingsFormValues) => {
    setIsLoading(true);
    try {
      // const success = await saveGlobalSettings(values);
      // if (success) {
      //   toast({
      //     title: 'Global Settings Saved',
      //     description: 'Application-wide settings have been updated.',
      //   });
      // } else {
        await saveGlobalSettings(values);
        toast({ title: 'Global Settings Saved', description: 'Application-wide settings have been updated.', });
      } catch (error: any) { // Use 'any' or a more specific error type if available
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
         <h1 className="text-3xl font-bold">Global Application Settings</h1>
         <Card>
           <CardHeader>
             <CardTitle>Loading Settings...</CardTitle>
             <CardDescription>Please wait while we fetch the current configuration.</CardDescription>
           </CardHeader>
           <CardContent>
             <div className="h-10 w-full animate-pulse rounded bg-muted"></div>
             <div className="mt-4 h-10 w-full animate-pulse rounded bg-muted"></div>
           </CardContent>
         </Card>
       </div>
     );
   }

  return (
    <div className="space-y-6">
        <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold flex items-center gap-2">
                <Settings /> Global Application Settings
            </h1>
             <Button variant="outline" asChild>
                <Link href="/admin/dashboard">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                </Link>
             </Button>
        </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Tax & Fees</CardTitle>
              <CardDescription>
                Set default Goods and Services Tax (GST) rate and late payment penalties.
                Specific item taxability is managed under Billing Configuration.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* GST Rate */}
              <FormField
                control={form.control}
                name="gstRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1"><Percent className="h-4 w-4 text-muted-foreground"/> Default GST Rate (%)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="e.g., 18" {...field} />
                    </FormControl>
                    <FormDescription>
                      The default GST percentage applied to taxable items. Typically split into CGST & SGST.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {/* Late Fee Percentage */}
              <FormField
                control={form.control}
                name="lateFeePercentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1"><Ban className="h-4 w-4 text-muted-foreground"/> Late Fee Penalty (%)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.1" placeholder="e.g., 5" {...field} />
                    </FormControl>
                    <FormDescription>
                      Percentage added to the outstanding amount if paid after the due date. Set to 0 for no late fee.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {/* Electricity Rate */}\n              
              <FormField
                control={form.control}
                name="electricityRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                    <Zap className="h-4 w-4 text-muted-foreground"/> Electricity Rate (per kWh)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="e.g., 7.5" {...field} />
                    </FormControl>
                    <FormDescription>
                      The rate charged for electricity consumption per kilowatt-hour (kWh).\n                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* <Card>
            <CardHeader>
              <CardTitle>Payment Gateway</CardTitle>
              <CardDescription>
                Enable or disable online payment options for residents via the portal.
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
                        Allow residents to pay bills through the portal. (Requires separate gateway integration setup)
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        aria-label="Enable Online Payments"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              {form.watch("paymentGatewayEnabled") && (
                 <div className="mt-4 rounded-md border border-dashed p-4 text-center text-muted-foreground">
                   Online Payment Gateway Configuration (Coming Soon)
                 </div>
              )}
            </CardContent>
          </Card> */}

          <div className="flex gap-2">
            <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving Settings...</span>
                </div>
                ) : (
                <div className="flex items-center gap-2">
                    <Save />
                    <span>Save Global Settings</span>
                </div>
                )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
