
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { FileText, Loader2, AlertCircle, Settings, ArrowLeft, Download, Printer } from 'lucide-react';
import type { Meter, MeterReading, Unit, Building, HousingComplex } from '@/types/meter';
import type { Bill } from '@/types/billing';
import Link from 'next/link';
import { format, parseISO, isValid } from 'date-fns';

// --- Mock Data & Functions (Replace with API calls/React Query) ---

// Mock Billing Configuration
interface BillingConfig {
  billingRatePerKwh: number;
  lateFeePercentage: number;
  billingCycleDay: number; // Day of the month (1-28)
}

const fetchBillingConfig = async (): Promise<BillingConfig> => {
  console.log('Fetching billing config...');
  await new Promise(resolve => setTimeout(resolve, 300));
  return {
    billingRatePerKwh: 0.15,
    lateFeePercentage: 5,
    billingCycleDay: 25,
  };
};

// Mock Data (aligning with types/meter.ts structure)
const mockCompanies: { id: string; name: string }[] = [
  { id: 'comp1', name: 'Apex Properties' },
  { id: 'comp2', name: 'Summit Real Estate' },
];

const mockComplexes: HousingComplex[] = [
  { id: 'complexAlpha', name: 'Complex Alpha', realEstateCompanyId: 'comp1', address: '123 Main St' },
  { id: 'complexBeta', name: 'Beta Residences', realEstateCompanyId: 'comp1', address: '456 Oak Ave' },
  { id: 'complexGamma', name: 'Gamma Gardens', realEstateCompanyId: 'comp2', address: '789 Pine Rd' },
];

const mockBuildings: Building[] = [
  { id: 'bldgA', name: 'Block A', housingComplexId: 'complexAlpha' },
  { id: 'bldgB', name: 'Block B', housingComplexId: 'complexAlpha' },
  { id: 'bldgC', name: 'Tower West', housingComplexId: 'complexBeta' },
  { id: 'bldgG1', name: 'Garden Villa 1', housingComplexId: 'complexGamma' },
];

const mockUnits: Unit[] = [
    { id: 'unit101', number: '101', buildingId: 'bldgA', ownerUserId: 'user3'},
    { id: 'unit102', number: '102', buildingId: 'bldgA', ownerUserId: 'user4'},
    { id: 'unit103', number: '103', buildingId: 'bldgA' }, // Vacant
    { id: 'unitB205', number: '205', buildingId: 'bldgB', ownerUserId: 'userFiona'},
    { id: 'unitC301', number: 'C-301', buildingId: 'bldgC'},
    { id: 'unitG1A', number: 'A', buildingId: 'bldgG1'},
];

// Mock Meters (focus on unit meters for billing)
const mockMeters: Meter[] = [
  { id: 'SN1001A', type: 'unit', ownerId: 'unit101', locationDescription: 'Apt 101 (Block A)', lastReading: 12050, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-15T10:00:00Z' },
  { id: 'SN1002B', type: 'unit', ownerId: 'unit102', locationDescription: 'Apt 102 (Block A)', lastReading: 8765, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-14T11:30:00Z' },
  { id: 'SN1003D', type: 'unit', ownerId: 'unit103', locationDescription: 'Apt 103 (Block A)', lastReading: 5500, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-15T11:00:00Z' }, // Updated date for unit 103
  { id: 'SN2005C', type: 'unit', ownerId: 'unitB205', locationDescription: 'Apt 205 (Block B)', lastReading: 21340, buildingId: 'bldgB', complexId: 'complexAlpha', lastReadingDate: '2024-07-16T09:15:00Z' },
  { id: 'SN_TW_301', type: 'unit', ownerId: 'unitC301', locationDescription: 'Apt C-301 (Tower West)', lastReading: 15000, buildingId: 'bldgC', complexId: 'complexBeta', lastReadingDate: '2024-07-10T14:00:00Z' },
  { id: 'SN_GV1_A', type: 'unit', ownerId: 'unitG1A', locationDescription: 'Villa A (Gamma Gardens)', lastReading: 3200, buildingId: 'bldgG1', complexId: 'complexGamma', lastReadingDate: '2024-07-12T10:30:00Z' },
];

// Mock Readings (ensure enough history for calculation)
const mockReadings: MeterReading[] = [
   // Current readings (match mockMeters lastReadingDate where applicable)
   { id: 'r1', meterId: 'SN1001A', readingValue: 12050, readingDate: '2024-07-15T10:00:00Z', enteredBy: 'Bob Staff' },
   { id: 'r2', meterId: 'SN1002B', readingValue: 8765, readingDate: '2024-07-14T11:30:00Z', enteredBy: 'Eve Staff' },
   { id: 'r11', meterId: 'SN1003D', readingValue: 5500, readingDate: '2024-07-15T11:00:00Z', enteredBy: 'Bob Staff' }, // Reading for unit 103
   { id: 'r3', meterId: 'SN2005C', readingValue: 21340, readingDate: '2024-07-16T09:15:00Z', enteredBy: 'Bob Staff' },
   { id: 'r20', meterId: 'SN_TW_301', readingValue: 15000, readingDate: '2024-07-10T14:00:00Z', enteredBy: 'Eve Staff'},
   { id: 'r21', meterId: 'SN_GV1_A', readingValue: 3200, readingDate: '2024-07-12T10:30:00Z', enteredBy: 'Bob Staff'},

   // Previous readings (needed for calculation)
   { id: 'r4', meterId: 'SN1001A', readingValue: 11900, readingDate: '2024-06-15T10:05:00Z', enteredBy: 'Bob Staff' },
   { id: 'r5', meterId: 'SN1002B', readingValue: 8600, readingDate: '2024-06-14T11:35:00Z', enteredBy: 'Eve Staff' },
   { id: 'r12', meterId: 'SN1003D', readingValue: 5350, readingDate: '2024-06-15T11:05:00Z', enteredBy: 'Bob Staff' }, // Previous for unit 103
   { id: 'r10', meterId: 'SN2005C', readingValue: 21150, readingDate: '2024-06-16T09:20:00Z', enteredBy: 'Bob Staff' },
   { id: 'r22', meterId: 'SN_TW_301', readingValue: 14750, readingDate: '2024-06-10T14:05:00Z', enteredBy: 'Eve Staff'},
   { id: 'r23', meterId: 'SN_GV1_A', readingValue: 3050, readingDate: '2024-06-12T10:35:00Z', enteredBy: 'Bob Staff'},

   // Older readings
   { id: 'r30', meterId: 'SN1001A', readingValue: 11750, readingDate: '2024-05-15T10:00:00Z', enteredBy: 'Bob Staff' },
   { id: 'r31', meterId: 'SN1002B', readingValue: 8450, readingDate: '2024-05-14T11:30:00Z', enteredBy: 'Eve Staff' },
   { id: 'r32', meterId: 'SN1003D', readingValue: 5200, readingDate: '2024-05-15T11:00:00Z', enteredBy: 'Bob Staff' },
];

// Mock function to calculate a single bill for a unit based on last two readings
const calculateBillForUnit = async (unitId: string, config: BillingConfig): Promise<Bill | { error: string }> => {
  console.log(`Calculating bill for Unit ID: ${unitId}`);
  await new Promise(resolve => setTimeout(resolve, 200)); // Simulate calculation time

  const meter = mockMeters.find(m => m.type === 'unit' && m.ownerId === unitId);
  if (!meter) {
    return { error: `No unit meter found for Unit ID ${unitId}.` };
  }

  const today = new Date();
  const calculationCutoffDate = new Date(); // Use current time as cutoff

  // Find the two most recent readings *before or on* the cutoff date
  const relevantReadings = mockReadings
    .filter(r => r.meterId === meter.id && isValid(parseISO(r.readingDate)) && parseISO(r.readingDate) <= calculationCutoffDate)
    .sort((a, b) => parseISO(b.readingDate).getTime() - parseISO(a.readingDate).getTime());

  if (relevantReadings.length < 2) {
    return { error: `Insufficient reading history for meter ${meter.id}. At least two readings are required.` };
  }

  const latestReading = relevantReadings[0];
  const previousReading = relevantReadings[1];

   // Ensure readings are valid dates after finding them
   if (!isValid(parseISO(latestReading.readingDate)) || !isValid(parseISO(previousReading.readingDate))) {
     return { error: `Invalid date format found in readings for meter ${meter.id}.` };
   }

  if (latestReading.readingValue < previousReading.readingValue) {
    // Consider flagging this instead of outright error in a real app
    return { error: `Error for meter ${meter.id}: Current reading (${latestReading.readingValue} on ${format(parseISO(latestReading.readingDate), 'P')}) is less than previous reading (${previousReading.readingValue} on ${format(parseISO(previousReading.readingDate), 'P')}). Cannot generate bill.` };
  }

  const usageKwh = latestReading.readingValue - previousReading.readingValue;
  const amountDue = usageKwh * config.billingRatePerKwh;
  const unit = mockUnits.find(u => u.id === unitId);

  const billDate = today;
  let dueDate = new Date(billDate);
  dueDate.setDate(dueDate.getDate() + 28); // Simple due date logic

  const generatedBill: Bill = {
    id: `bill_${unitId}_${latestReading.readingDate.split('T')[0]}`, // Use latest reading date in ID
    unitId: unitId,
    userId: unit?.ownerUserId,
    billPeriodStart: previousReading.readingDate, // Actual previous reading date
    billPeriodEnd: latestReading.readingDate,     // Actual latest reading date
    billDate: billDate.toISOString(),
    dueDate: dueDate.toISOString(),
    amountDue: parseFloat(amountDue.toFixed(2)),
    usageKwh: usageKwh,
    status: 'Draft', // Bill is just a preview initially
    startReadingId: previousReading.id,
    endReadingId: latestReading.id,
    startReadingValue: previousReading.readingValue,
    endReadingValue: latestReading.readingValue,
    billingRatePerKwh: config.billingRatePerKwh,
    commonAreaCharge: 0, // Placeholder
  };

  console.log("Generated Bill Preview:", generatedBill);
  return generatedBill;
};


// --- Component ---

export default function StaffGenerateBillPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingConfig, setIsFetchingConfig] = useState(true);
  const [billingConfig, setBillingConfig] = useState<BillingConfig | null>(null);
  const [selectedComplexId, setSelectedComplexId] = useState<string | undefined>(undefined);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | undefined>(undefined);
  const [selectedUnitId, setSelectedUnitId] = useState<string | undefined>(undefined);
  const [generatedBill, setGeneratedBill] = useState<Bill | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Load billing config on mount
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

  // Filter buildings based on selected complex
  const buildingsInComplex = useMemo(() => {
    if (!selectedComplexId) return [];
    return mockBuildings.filter(b => b.housingComplexId === selectedComplexId);
  }, [selectedComplexId]);

  // Filter units based on selected building
  const unitsInBuilding = useMemo(() => {
    if (!selectedBuildingId) return [];
    return mockUnits.filter(u => u.buildingId === selectedBuildingId);
  }, [selectedBuildingId]);

    // Reset building and unit when complex changes
   useEffect(() => {
       setSelectedBuildingId(undefined);
       setSelectedUnitId(undefined);
       setGeneratedBill(null);
       setGenerationError(null);
   }, [selectedComplexId]);

   // Reset unit when building changes
   useEffect(() => {
       setSelectedUnitId(undefined);
       setGeneratedBill(null);
       setGenerationError(null);
   }, [selectedBuildingId]);

   // Clear bill preview when unit changes
    useEffect(() => {
        setGeneratedBill(null);
        setGenerationError(null);
    }, [selectedUnitId]);


  const handleGenerateBillPreview = async () => {
    if (!billingConfig || !selectedUnitId) {
      toast({ title: "Selection Required", description: "Please select a complex, building, and unit.", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    setGeneratedBill(null);
    setGenerationError(null);
    try {
      const result = await calculateBillForUnit(selectedUnitId, billingConfig);
      if ('error' in result) {
         setGenerationError(result.error);
          toast({ title: "Bill Generation Error", description: result.error, variant: "destructive", duration: 7000 });
      } else {
          setGeneratedBill(result);
          toast({ title: "Bill Preview Generated", description: `Preview for Unit ${selectedUnitId} is ready.` });
      }
    } catch (error) {
      const errorMsg = "An unexpected error occurred during bill calculation.";
      console.error("Bill calculation failed:", error);
      setGenerationError(errorMsg);
      toast({ title: "Calculation Failed", description: errorMsg, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

    const handleExportPdf = () => {
        if (!generatedBill) return;
        // TODO: Implement PDF generation logic here
        toast({ title: "Export PDF (Not Implemented)", description: "Functionality to generate PDF bill needs to be added." });
        console.log("Exporting Bill as PDF:", generatedBill);
    };

     const handlePrintBill = () => {
        if (!generatedBill) return;
        // TODO: Implement print logic
        toast({ title: "Print Bill (Not Implemented)", description: "Functionality to print the bill needs to be added." });
        console.log("Printing Bill:", generatedBill);
        // Consider using a dedicated print component or styling for better results than window.print()
    };

  const ownerName = useMemo(() => {
      if (!selectedUnitId) return "N/A";
      const unit = mockUnits.find(u => u.id === selectedUnitId);
      if (!unit?.ownerUserId) return "Vacant/Unassigned";
      // In a real app, fetch user details based on ownerUserId
      const mockUsers = [
            { id: 'user3', name: 'Charlie User'},
            { id: 'user4', name: 'David Resident'},
            { id: 'userFiona', name: 'Fiona Tenant'},
      ];
      const owner = mockUsers.find(u => u.id === unit.ownerUserId);
      return owner?.name || `User ID: ${unit.ownerUserId}`;
  }, [selectedUnitId]);

  // Helper to safely format dates
   const formatDateSafe = (dateString: string | undefined, formatString: string = 'PPP') => {
       if (!dateString) return 'N/A';
       try {
           const date = parseISO(dateString);
           return isValid(date) ? format(date, formatString) : 'Invalid Date';
       } catch (error) {
           console.error("Date formatting error:", error);
           return 'Invalid Date';
       }
   };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <FileText /> Generate Bill
        </h1>
         <Button variant="outline" asChild>
             <Link href="/staff/dashboard">
                 <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
             </Link>
         </Button>
      </div>
      <p className="text-muted-foreground">
        Select a unit to calculate and preview its electricity bill based on the two most recent readings and current billing configuration.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Select Unit</CardTitle>
          <CardDescription>Choose the housing complex, building, and specific unit to generate a bill for.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isFetchingConfig ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading Configuration...
              </div>
          ) : !billingConfig ? (
              <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-4 w-4"/> Billing configuration not loaded.
                   <Button variant="link" size="sm" asChild className="p-0 h-auto">
                        <Link href="/admin/billing">
                           <Settings className="mr-1 h-3 w-3"/> Go to Config
                        </Link>
                    </Button>
              </div>
          ) : (
               <p className="text-sm text-muted-foreground">
                  Using Rate: ${billingConfig.billingRatePerKwh.toFixed(3)}/kWh | Cycle Day: {billingConfig.billingCycleDay} | Late Fee: {billingConfig.lateFeePercentage}%
              </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Complex Selector */}
             <div className="space-y-1">
                 <Label htmlFor="complex-select">Complex</Label>
                 <Select
                     value={selectedComplexId}
                     onValueChange={setSelectedComplexId}
                     disabled={isFetchingConfig || !billingConfig}
                 >
                     <SelectTrigger id="complex-select">
                         <SelectValue placeholder="Select Complex..." />
                     </SelectTrigger>
                     <SelectContent>
                         {mockComplexes.map(complex => (
                             <SelectItem key={complex.id} value={complex.id}>
                                 {complex.name}
                             </SelectItem>
                         ))}
                     </SelectContent>
                 </Select>
             </div>

             {/* Building Selector */}
             <div className="space-y-1">
                 <Label htmlFor="building-select">Building</Label>
                 <Select
                    value={selectedBuildingId}
                    onValueChange={setSelectedBuildingId}
                    disabled={!selectedComplexId}
                 >
                     <SelectTrigger id="building-select">
                         <SelectValue placeholder="Select Building..." />
                     </SelectTrigger>
                     <SelectContent>
                         {buildingsInComplex.map(building => (
                             <SelectItem key={building.id} value={building.id}>
                                 {building.name}
                             </SelectItem>
                         ))}
                     </SelectContent>
                 </Select>
             </div>

             {/* Unit Selector */}
              <div className="space-y-1">
                 <Label htmlFor="unit-select">Unit</Label>
                 <Select
                    value={selectedUnitId}
                    onValueChange={setSelectedUnitId}
                    disabled={!selectedBuildingId}
                 >
                     <SelectTrigger id="unit-select">
                         <SelectValue placeholder="Select Unit..." />
                     </SelectTrigger>
                     <SelectContent>
                         {unitsInBuilding.map(unit => (
                             <SelectItem key={unit.id} value={unit.id}>
                                 Unit {unit.number} {unit.ownerUserId ? '' : '(Vacant)'}
                             </SelectItem>
                         ))}
                     </SelectContent>
                 </Select>
                 {selectedUnitId && (
                    <p className="text-xs text-muted-foreground">Owner: {ownerName}</p>
                 )}
             </div>
          </div>

        </CardContent>
         <CardFooter>
            <Button onClick={handleGenerateBillPreview} disabled={isLoading || !selectedUnitId || !billingConfig}>
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating Preview...</span>
                </div>
              ) : (
                'Generate Bill Preview'
              )}
            </Button>
         </CardFooter>
      </Card>

      {/* Bill Preview Section */}
      {(generatedBill || generationError) && (
        <Card>
          <CardHeader>
            <CardTitle>Bill Preview</CardTitle>
            {generatedBill && <CardDescription>Review the generated bill details below. This is a draft and not yet finalized.</CardDescription>}
            {generationError && <CardDescription className="text-destructive">{generationError}</CardDescription>}
          </CardHeader>
          {generatedBill && !generationError && (
            <>
              <CardContent className="space-y-4 border rounded-md p-4 m-6 mt-0 bg-background/50">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-primary">Electricity Bill</h3>
                    <Badge variant={generatedBill.status === 'Draft' ? 'outline' : 'default'}>{generatedBill.status}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                    <div><strong>Unit:</strong> {mockUnits.find(u => u.id === generatedBill.unitId)?.number} ({mockBuildings.find(b => b.id === mockUnits.find(u => u.id === generatedBill.unitId)?.buildingId)?.name})</div>
                    <div><strong>Resident:</strong> {ownerName}</div>
                    <div><strong>Bill ID:</strong> <span className="font-mono text-xs">{generatedBill.id}</span></div>
                    <div><strong>Bill Date:</strong> {formatDateSafe(generatedBill.billDate)}</div>
                    <div><strong>Billing Period:</strong> {formatDateSafe(generatedBill.billPeriodStart)} - {formatDateSafe(generatedBill.billPeriodEnd)}</div>
                     <div><strong>Due Date:</strong> <span className="font-semibold">{formatDateSafe(generatedBill.dueDate)}</span></div>
                </div>

                <div className="mt-4 pt-4 border-t">
                    <h4 className="font-semibold mb-2">Usage Details</h4>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
                         <div>Previous Reading ({formatDateSafe(generatedBill.billPeriodStart, 'PP')}):</div>
                         <div className="text-right">{generatedBill.startReadingValue?.toLocaleString()} kWh</div>
                         <div>Current Reading ({formatDateSafe(generatedBill.billPeriodEnd, 'PP')}):</div>
                         <div className="text-right">{generatedBill.endReadingValue?.toLocaleString()} kWh</div>
                         <div className="font-medium">Total Usage:</div>
                         <div className="text-right font-medium">{generatedBill.usageKwh?.toLocaleString() ?? 'N/A'} kWh</div>
                    </div>
                </div>

                <div className="mt-4 pt-4 border-t">
                    <h4 className="font-semibold mb-2">Charges</h4>
                     <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
                          <div>Electricity Usage ({generatedBill.usageKwh?.toLocaleString() ?? '?'} kWh @ ${generatedBill.billingRatePerKwh?.toFixed(3)}/kWh):</div>
                         <div className="text-right">${(generatedBill.usageKwh * (generatedBill.billingRatePerKwh || 0)).toFixed(2)}</div>
                         {/* Add Common Area Charges row here if implemented */}
                         {/* <div>Common Area Charges:</div>
                         <div className="text-right">${generatedBill.commonAreaCharge?.toFixed(2)}</div> */}
                          <div className="mt-2 pt-2 border-t font-bold text-base">Amount Due:</div>
                         <div className="mt-2 pt-2 border-t font-bold text-base text-right">${generatedBill.amountDue?.toFixed(2)}</div>
                    </div>
                </div>

                {/* Add Notes/Payment Info section if needed */}

              </CardContent>
              <CardFooter className="flex justify-end gap-2">
                <Button variant="outline" onClick={handlePrintBill}>
                    <Printer className="mr-2 h-4 w-4" /> Print Bill
                </Button>
                <Button onClick={handleExportPdf}>
                    <Download className="mr-2 h-4 w-4" /> Export as PDF
                </Button>
                {/* Add a "Finalize Bill" button if needed, which would change status and save */}
              </CardFooter>
            </>
          )}
        </Card>
      )}
    </div>
  );
}

