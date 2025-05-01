'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';
import { FileText, Loader2, AlertCircle, Settings, ArrowLeft } from 'lucide-react';
import type { Meter, MeterReading, Unit } from '@/types/meter';
import type { Bill } from '@/types/billing'; // Assuming a separate billing type file
import Link from 'next/link';

// --- Mock Data & Functions (Replace with API calls) ---

// Mock Billing Configuration (reuse fetch logic if available, else define here)
interface BillingConfig {
  billingRatePerKwh: number;
  lateFeePercentage: number;
  billingCycleDay: number; // Day of the month (1-28)
}

const fetchBillingConfig = async (): Promise<BillingConfig> => {
  console.log('Fetching billing config...');
  await new Promise(resolve => setTimeout(resolve, 500));
  return {
    billingRatePerKwh: 0.15, // Example rate
    lateFeePercentage: 5,
    billingCycleDay: 25, // Example cycle day
  };
};

// Mock Meters (focus on unit meters for billing)
const mockMeters: Meter[] = [
  { id: 'SN1001A', type: 'unit', ownerId: 'unit101', locationDescription: 'Apt 101 (Block A)', lastReading: 12050, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-15T10:00:00Z' },
  { id: 'SN1002B', type: 'unit', ownerId: 'unit102', locationDescription: 'Apt 102 (Block A)', lastReading: 8765, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-14T11:30:00Z' },
  { id: 'SN2005C', type: 'unit', ownerId: 'unitB205', locationDescription: 'Apt 205 (Block B)', lastReading: 21340, buildingId: 'bldgB', complexId: 'complexAlpha', lastReadingDate: '2024-07-16T09:15:00Z' },
  // Add a meter whose last reading is older, eligible for billing
  { id: 'SN1003D', type: 'unit', ownerId: 'unit103', locationDescription: 'Apt 103 (Block A)', lastReading: 5500, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-06-15T11:00:00Z' },
];

// Mock Readings (including previous readings)
const mockReadings: MeterReading[] = [
   // Current readings (match mockMeters lastReadingDate)
   { id: 'r1', meterId: 'SN1001A', readingValue: 12050, readingDate: '2024-07-15T10:00:00Z', enteredBy: 'Bob Staff' },
   { id: 'r2', meterId: 'SN1002B', readingValue: 8765, readingDate: '2024-07-14T11:30:00Z', enteredBy: 'Eve Staff' },
   { id: 'r3', meterId: 'SN2005C', readingValue: 21340, readingDate: '2024-07-16T09:15:00Z', enteredBy: 'Bob Staff' },
   // Previous readings (needed for calculation)
   { id: 'r4', meterId: 'SN1001A', readingValue: 11900, readingDate: '2024-06-15T10:05:00Z', enteredBy: 'Bob Staff' },
   { id: 'r5', meterId: 'SN1002B', readingValue: 8600, readingDate: '2024-06-14T11:35:00Z', enteredBy: 'Eve Staff' },
   { id: 'r10', meterId: 'SN2005C', readingValue: 21150, readingDate: '2024-06-16T09:20:00Z', enteredBy: 'Bob Staff' },
   // Reading for SN1003D
   { id: 'r11', meterId: 'SN1003D', readingValue: 5500, readingDate: '2024-06-15T11:00:00Z', enteredBy: 'Bob Staff' }, // "Current" for this meter
   { id: 'r12', meterId: 'SN1003D', readingValue: 5350, readingDate: '2024-05-15T11:05:00Z', enteredBy: 'Bob Staff' }, // Previous for this meter
];

// Mock Units (needed to link meter ownerId to potential resident info)
const mockUnits: Unit[] = [
    { id: 'unit101', number: '101', buildingId: 'bldgA', ownerUserId: 'user3'},
    { id: 'unit102', number: '102', buildingId: 'bldgA', ownerUserId: 'user4'},
    { id: 'unit103', number: '103', buildingId: 'bldgA' }, // Vacant or owner TBD
    { id: 'unitB205', number: '205', buildingId: 'bldgB', ownerUserId: 'userFiona'},
]

// Mock function to simulate generating and saving bills
const generateAndSaveBills = async (config: BillingConfig): Promise<{ successCount: number; errorCount: number; errors: string[] }> => {
  console.log('Generating bills with config:', config);
  await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing time

  let successCount = 0;
  let errorCount = 0;
  const errors: string[] = [];
  const generatedBills: Bill[] = [];

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  // Determine the billing period based on the cycle day
  // This is simplified: assumes billing happens *after* the cycle day for the *previous* period
  let billPeriodEnd = new Date(currentYear, currentMonth, config.billingCycleDay);
  if (today.getDate() <= config.billingCycleDay) {
    // If we are before or on the cycle day this month, bill for the period ending last month's cycle day
    billPeriodEnd.setMonth(billPeriodEnd.getMonth() - 1);
  }
  let billPeriodStart = new Date(billPeriodEnd);
  billPeriodStart.setMonth(billPeriodStart.getMonth() - 1); // Approximately one month before

  const billDate = today;
  let dueDate = new Date(billDate);
  dueDate.setDate(dueDate.getDate() + 28); // Example: Due 4 weeks from bill date

  console.log(`Billing Period: ${billPeriodStart.toISOString().split('T')[0]} to ${billPeriodEnd.toISOString().split('T')[0]}`);


  const unitMeters = mockMeters.filter(m => m.type === 'unit');

  for (const meter of unitMeters) {
     // Find the latest reading *within or just after* the billing period end date
     const latestReading = mockReadings
         .filter(r => r.meterId === meter.id && new Date(r.readingDate) <= billPeriodEnd) // Readings up to end date
         .sort((a, b) => new Date(b.readingDate).getTime() - new Date(a.readingDate).getTime())[0];

     // Find the reading *just before* the billing period start date (or the one before the latest reading)
     const previousReading = mockReadings
         .filter(r => r.meterId === meter.id && new Date(r.readingDate) < (latestReading ? new Date(latestReading.readingDate) : billPeriodStart))
         .sort((a, b) => new Date(b.readingDate).getTime() - new Date(a.readingDate).getTime())[0];


     if (!latestReading) {
         const msg = `Skipping ${meter.locationDescription}: No reading found within the billing period.`;
         console.warn(msg);
         // errors.push(msg); // Optionally report as error or just skip
         continue;
     }

     if (!previousReading) {
         const msg = `Skipping ${meter.locationDescription}: Cannot determine previous reading for usage calculation.`;
         console.warn(msg);
         errors.push(msg);
         errorCount++;
         continue;
     }

     // Basic validation
     if (latestReading.readingValue < previousReading.readingValue) {
         const msg = `Error for ${meter.locationDescription}: Current reading (${latestReading.readingValue}) is less than previous (${previousReading.readingValue}). Manual review needed.`;
         console.error(msg);
         errors.push(msg);
         errorCount++;
         continue; // Don't generate bill if reading is suspect
     }

     const usageKwh = latestReading.readingValue - previousReading.readingValue;
     const amountDue = usageKwh * config.billingRatePerKwh;

     // Find unit owner information (optional, for the bill record)
     const unit = mockUnits.find(u => u.id === meter.ownerId);

     const newBill: Bill = {
         id: `bill_${meter.ownerId}_${billPeriodEnd.toISOString().split('T')[0]}`, // Simple unique ID
         unitId: meter.ownerId,
         userId: unit?.ownerUserId, // Link to the resident user if available
         billPeriodStart: billPeriodStart.toISOString(),
         billPeriodEnd: latestReading.readingDate, // Use actual latest reading date as period end
         billDate: billDate.toISOString(),
         dueDate: dueDate.toISOString(),
         amountDue: parseFloat(amountDue.toFixed(2)), // Ensure 2 decimal places
         usageKwh: usageKwh,
         status: 'Due',
         // Add meter reading IDs used for this bill
         startReadingId: previousReading.id,
         endReadingId: latestReading.id,
         startReadingValue: previousReading.readingValue,
         endReadingValue: latestReading.readingValue,
         // Common area charges calculation would go here if implemented
         commonAreaCharge: 0, // Placeholder
     };

     generatedBills.push(newBill);
     successCount++;
     console.log(`Generated Bill:`, newBill);

     // TODO: In a real app, save 'generatedBills' array to the database
     // TODO: Potentially update meter readings to mark them as 'billed'
  }

   // Simulate saving common area charges (Not implemented calculation/distribution)
   console.warn("Common area charge distribution is not implemented.");


  return { successCount, errorCount, errors };
};


// --- Component ---

export default function StaffGenerateBillsPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [billingConfig, setBillingConfig] = useState<BillingConfig | null>(null);
  const [isFetchingConfig, setIsFetchingConfig] = useState(true);
  const [lastResult, setLastResult] = useState<{ successCount: number; errorCount: number; errors: string[] } | null>(null);

  useEffect(() => {
    async function loadConfig() {
      setIsFetchingConfig(true);
      try {
        const config = await fetchBillingConfig();
        setBillingConfig(config);
      } catch (error) {
        console.error("Failed to load billing config:", error);
        toast({ title: "Error Loading Configuration", variant: "destructive" });
      } finally {
        setIsFetchingConfig(false);
      }
    }
    loadConfig();
  }, []);

  const handleGenerateBills = async () => {
    if (!billingConfig) {
      toast({ title: "Cannot Generate Bills", description: "Billing configuration is not loaded.", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    setLastResult(null); // Clear previous results
    try {
      const result = await generateAndSaveBills(billingConfig);
      setLastResult(result);
      if (result.successCount > 0 && result.errorCount === 0) {
          toast({
              title: "Bill Generation Complete",
              description: `${result.successCount} bills generated successfully.`,
          });
      } else if (result.successCount > 0 && result.errorCount > 0) {
           toast({
              title: "Bill Generation Partially Complete",
              description: `${result.successCount} bills generated, but ${result.errorCount} errors occurred. Check details.`,
              variant: "default", // Use warning variant if available
              duration: 7000
           });
       } else if (result.errorCount > 0) {
           toast({
               title: "Bill Generation Failed",
               description: `Could not generate bills due to ${result.errorCount} errors. Check details.`,
               variant: "destructive",
               duration: 7000
           });
      } else {
          toast({
              title: "No Bills Generated",
              description: "No applicable meters or readings found for the current period.",
              variant: "default"
          });
      }
    } catch (error) {
      console.error("Bill generation failed:", error);
      toast({ title: "Bill Generation Failed", description: "An unexpected error occurred.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <FileText /> Generate Monthly Bills
      </h1>
      <p className="text-muted-foreground">
        Trigger the process to calculate and generate bills for residents based on recent meter readings and billing configuration.
      </p>

      {isFetchingConfig ? (
        <Card>
          <CardHeader>
            <CardTitle>Loading Configuration...</CardTitle>
          </CardHeader>
          <CardContent>
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : !billingConfig ? (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle /> Billing Configuration Not Loaded
            </CardTitle>
            <CardDescription>
              Could not load the billing settings. Please ensure they are configured correctly in the admin panel.
            </CardDescription>
          </CardHeader>
           <CardContent>
                <Button variant="secondary" asChild>
                    <Link href="/admin/billing">
                        <Settings className="mr-2 h-4 w-4"/> Go to Billing Config
                    </Link>
                </Button>
           </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Start Bill Generation</CardTitle>
            <CardDescription>
              Using rate: ${billingConfig.billingRatePerKwh.toFixed(2)}/kWh. Late fee: {billingConfig.lateFeePercentage}%. Cycle Day: {billingConfig.billingCycleDay}.
              <br />
               Note: This process typically runs automatically but can be triggered manually here if needed. Ensure all readings for the period are entered first.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleGenerateBills} disabled={isLoading}>
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating Bills...</span>
                </div>
              ) : (
                'Generate Bills Now'
              )}
            </Button>
             <Button variant="outline" asChild className="ml-2">
                <Link href="/staff/dashboard">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {lastResult && (
        <Card>
          <CardHeader>
            <CardTitle>Generation Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
             <p>Successfully generated: <span className="font-semibold">{lastResult.successCount}</span> bills.</p>
             <p>Errors encountered: <span className="font-semibold">{lastResult.errorCount}</span>.</p>
             {lastResult.errors.length > 0 && (
                <div className="mt-4 space-y-2 rounded-md border border-destructive bg-destructive/10 p-4">
                    <h4 className="font-semibold text-destructive">Error Details:</h4>
                    <ul className="list-disc pl-5 text-sm text-destructive/90 max-h-40 overflow-y-auto">
                        {lastResult.errors.map((err, index) => (
                            <li key={index}>{err}</li>
                        ))}
                    </ul>
                </div>
             )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
