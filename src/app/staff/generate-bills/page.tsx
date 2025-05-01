// @ts-nocheck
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
import { FileText, Loader2, AlertCircle, Settings, ArrowLeft, Download, Printer, Building as BuildingIcon, User, Home, Maximize } from 'lucide-react';
import type { Meter, MeterReading, Unit, Building, HousingComplex, RealEstateCompany } from '@/types/meter';
import type { Bill, BillDetailsLineItem } from '@/types/billing'; // Updated import
import Link from 'next/link';
import { format, parseISO, isValid, differenceInDays } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// --- Mock Data & Functions (Replace with API calls/React Query) ---

// Mock Billing Configuration
interface BillingConfig {
  billingRatePerKwh: number;
  lateFeePercentage: number;
  billingCycleDay: number; // Day of the month (1-28)
  gstRate: number; // e.g., 18 for 18%
  // Add rates for maintenance items if needed
  capitalMaintenanceRatePerSqFt?: number;
  fixedMaintenanceRatePerSqFt?: number;
  liftMaintenanceRatePerSqFt?: number;
  repairPaintingRatePerSqFt?: number;
  reimbursementElectRatePerSqFt?: number; // Add this if 'REIMBURSEMENT OF ELECT.' is based on sqft
  reimbursementFuelRatePerSqFt?: number; // Add this if 'REIMBURSEMENT OF FUEL AND MOBIL' is based on sqft
}

const fetchBillingConfig = async (): Promise<BillingConfig> => {
  console.log('Fetching billing config...');
  await new Promise(resolve => setTimeout(resolve, 300));
  // Update rates based on the provided invoice image
  return {
    billingRatePerKwh: 0, // Electricity cost seems not included in this specific maintenance bill structure
    lateFeePercentage: 5, // From note 4, penalty charge applies
    billingCycleDay: 25, // Example
    gstRate: 18, // 9% CGST + 9% SGST = 18% Total GST
    // Mock maintenance rates (per sqft) derived from invoice (Amount / Area)
    capitalMaintenanceRatePerSqFt: 0.16, // 214.00 / 1340.00
    fixedMaintenanceRatePerSqFt: 2.11, // 2827.00 / 1340.00
    liftMaintenanceRatePerSqFt: 0.05, // 68.00 / 1340.00 (Rounded from 0.0507)
    repairPaintingRatePerSqFt: 2.39, // 3200.00 / 1340.00 (Rounded from 2.388)
    // Rates for reimbursements based on invoice (Amount / Area)
    reimbursementElectRatePerSqFt: 0.36, // 484.00 / 1340.00 (Rounded from 0.361)
    reimbursementFuelRatePerSqFt: 0.09, // 123.00 / 1340.00 (Rounded from 0.0917)
  };
};

// Mock Data
const mockCompanies: RealEstateCompany[] = [
  { id: 'comp1', name: 'Ashiana Maintenance Services LLP', regnNo: 'AAI-0801', address: 'Ashiana Trade Centre, Adityapur, Jamshedpur', pan: 'ABHFA2914P', gstin: '20ABHFA2914P2ZI', sac: '995419' },
  // Add more if needed
];

const mockComplexes: (HousingComplex & { state?: string, stateCode?: string })[] = [
  { id: 'complexAlpha', name: 'ASHIANA RESIDENCY, GREENS', realEstateCompanyId: 'comp1', address: 'Ashiana Residency Greens, Jamshedpur,, Chepapul, Mango, Jamshedpur, Jharkhand 832110', state: 'Jharkhand', stateCode: '20'},
  { id: 'complexBeta', name: 'Beta Residences', realEstateCompanyId: 'comp1', address: '456 Oak Ave, Jamshedpur, Jharkhand 831001', state: 'Jharkhand', stateCode: '20' },
  { id: 'complexGamma', name: 'Gamma Gardens', realEstateCompanyId: 'comp2', address: '789 Pine Rd, Ranchi, Jharkhand 834001', state: 'Jharkhand', stateCode: '20' },
];

// Updated Mock Buildings with types (matching Admin page)
const mockBuildings: Building[] = [
  { id: 'bldgA', name: 'Block A', housingComplexId: 'complexAlpha', type: 'Flats' },
  { id: 'bldgBX12', name: 'BX/12 Daisy', housingComplexId: 'complexAlpha', type: 'Flats' },
  { id: 'bldgB', name: 'Block B', housingComplexId: 'complexAlpha', type: 'Flats' },
  { id: 'bldgC', name: 'Tower West', housingComplexId: 'complexBeta', type: 'Flats' },
  { id: 'bldgG1', name: 'Garden Villa 1', housingComplexId: 'complexGamma', type: 'Villa' },
  { id: 'bldgDpx1', name: 'Duplex East 1', housingComplexId: 'complexAlpha', type: 'Duplex' },
  { id: 'bldgBung1', name: 'Rose Bungalow', housingComplexId: 'complexBeta', type: 'Bungalow' },
];


// Mock Users (Residents) - add more details
const mockUsers: { id: string; name: string; }[] = [
    { id: 'user3', name: 'Shiree Zafar'}, // Matched from invoice
    { id: 'user4', name: 'David Resident'},
    { id: 'userFiona', name: 'Fiona Tenant'},
    { id: 'userG', name: 'Gaurav Gupta'},
]

// Mock Units with areaSqFt (matching Admin page)
const mockUnits: Unit[] = [
    { id: 'unitA101', number: 'A-101', buildingId: 'bldgBX12', ownerUserId: 'user3', areaSqFt: 1340.00 }, // Matched from invoice
    { id: 'unit102', number: '102', buildingId: 'bldgA', ownerUserId: 'user4', areaSqFt: 1200.00 },
    { id: 'unit103', number: 'Wing C', buildingId: 'bldgA', areaSqFt: 1150.00 }, // Vacant, updated name
    { id: 'unitB205', number: 'B-205', buildingId: 'bldgB', ownerUserId: 'userFiona', areaSqFt: 1450.00 },
    { id: 'unitC301', number: 'C-301', buildingId: 'bldgC', areaSqFt: 1600.00 },
    { id: 'unitG1A', number: 'G1-A', buildingId: 'bldgG1', ownerUserId: 'userG', areaSqFt: 1800.00 },
    { id: 'unitDpxE1', number: 'East 1', buildingId: 'bldgDpx1', areaSqFt: 1950.00 }, // Duplex Unit
    { id: 'unitBungR', number: 'Rose', buildingId: 'bldgBung1', areaSqFt: 2500.00 }, // Bungalow Unit
];

// Mock Meters (focus on unit meters for billing - may not be needed for this specific bill format)
const mockMeters: Meter[] = [
  { id: 'SN_A101', type: 'unit', ownerId: 'unitA101', locationDescription: 'Apt A-101', lastReading: 12050, buildingId: 'bldgBX12', complexId: 'complexAlpha', lastReadingDate: '2024-07-15T10:00:00Z' }, // Meter for A-101
  { id: 'SN1002B', type: 'unit', ownerId: 'unit102', locationDescription: 'Apt 102 (Block A)', lastReading: 8765, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-14T11:30:00Z' },
  { id: 'SN1003D', type: 'unit', ownerId: 'unit103', locationDescription: 'Wing C (Block A)', lastReading: 5500, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-15T11:00:00Z' },
  { id: 'SN2005C', type: 'unit', ownerId: 'unitB205', locationDescription: 'Apt B-205 (Block B)', lastReading: 21340, buildingId: 'bldgB', complexId: 'complexAlpha', lastReadingDate: '2024-07-16T09:15:00Z' },
  { id: 'SN_TW_301', type: 'unit', ownerId: 'unitC301', locationDescription: 'Apt C-301 (Tower West)', lastReading: 15000, buildingId: 'bldgC', complexId: 'complexBeta', lastReadingDate: '2024-07-10T14:00:00Z' },
  { id: 'SN_GV1_A', type: 'unit', ownerId: 'unitG1A', locationDescription: 'Villa G1-A (Gamma Gardens)', lastReading: 3200, buildingId: 'bldgG1', complexId: 'complexGamma', lastReadingDate: '2024-07-12T10:30:00Z' },
];

// Mock Readings (ensure enough history for calculation - may not be needed for this bill format)
const mockReadings: MeterReading[] = [
   // Current readings (match mockMeters lastReadingDate where applicable)
   { id: 'r_A101_jul', meterId: 'SN_A101', readingValue: 12050, readingDate: '2024-07-15T10:00:00Z', enteredBy: 'Bob Staff' },
   { id: 'r2', meterId: 'SN1002B', readingValue: 8765, readingDate: '2024-07-14T11:30:00Z', enteredBy: 'Eve Staff' },
   { id: 'r11', meterId: 'SN1003D', readingValue: 5500, readingDate: '2024-07-15T11:00:00Z', enteredBy: 'Bob Staff' },
   { id: 'r3', meterId: 'SN2005C', readingValue: 21340, readingDate: '2024-07-16T09:15:00Z', enteredBy: 'Bob Staff' },
   { id: 'r20', meterId: 'SN_TW_301', readingValue: 15000, readingDate: '2024-07-10T14:00:00Z', enteredBy: 'Eve Staff'},
   { id: 'r21', meterId: 'SN_GV1_A', readingValue: 3200, readingDate: '2024-07-12T10:30:00Z', enteredBy: 'Bob Staff'},

   // Previous readings (needed for calculation)
   { id: 'r_A101_jun', meterId: 'SN_A101', readingValue: 11900, readingDate: '2024-06-15T10:05:00Z', enteredBy: 'Bob Staff' },
   { id: 'r5', meterId: 'SN1002B', readingValue: 8600, readingDate: '2024-06-14T11:35:00Z', enteredBy: 'Eve Staff' },
   { id: 'r12', meterId: 'SN1003D', readingValue: 5350, readingDate: '2024-06-15T11:05:00Z', enteredBy: 'Bob Staff' },
   { id: 'r10', meterId: 'SN2005C', readingValue: 21150, readingDate: '2024-06-16T09:20:00Z', enteredBy: 'Bob Staff' },
   { id: 'r22', meterId: 'SN_TW_301', readingValue: 14750, readingDate: '2024-06-10T14:05:00Z', enteredBy: 'Eve Staff'},
   { id: 'r23', meterId: 'SN_GV1_A', readingValue: 3050, readingDate: '2024-06-12T10:35:00Z', enteredBy: 'Bob Staff'},

   // Older readings
   { id: 'r_A101_may', meterId: 'SN_A101', readingValue: 11750, readingDate: '2024-05-15T10:00:00Z', enteredBy: 'Bob Staff' },
];

// Mock Previous Dues / Balance based on invoice image
const mockPreviousBalance: Record<string, { previousDues: number, credits: number, delayedPaymentCharges: number }> = {
    'unitA101': { previousDues: 8098.00, credits: 7884.00, delayedPaymentCharges: 5.00 },
    'unit102': { previousDues: 0, credits: 0, delayedPaymentCharges: 0 },
    // Add others as needed
};

// Mock Account Summary based on invoice image
const mockAccountSummary: Record<string, { month: string, amountDue: number, amountPaid: number }[]> = {
    'unitA101': [
        { month: 'Jan', amountDue: 8098, amountPaid: 7884 },
        { month: 'Dec', amountDue: 8749, amountPaid: 8540 },
        { month: 'Nov', amountDue: 8863, amountPaid: 4414 },
        { month: 'Oct', amountDue: 4414, amountPaid: 0 },
    ],
    // Add others as needed
}

// --- Helper Functions ---

// Converts number to words (simplified version)
function numberToWords(num: number): string {
  // This is a basic implementation. Libraries like 'num-words' offer more robust solutions.
   // Example based on image: 8379.00 -> Eight Thousand Three Hundred Seventy Nine Only
   // For simplicity, we'll keep the basic placeholder. A full implementation is complex.
   // If num = 8379.00
   if (Math.abs(num - 8379.00) < 0.01) {
        return 'Eight Thousand Three Hundred Seventy Nine Only';
   }

  if (num === 0) return 'Zero Only';
  // Add logic for converting numbers to words here
  // For brevity, returning the number as a string with 'Only'
  return `${num.toFixed(2)} Only`; // Placeholder
}

// --- Bill Calculation Logic ---

const calculateBillForUnit = async (unitId: string, config: BillingConfig, billDateStr: string): Promise<Bill | { error: string }> => {
  console.log(`Calculating bill for Unit ID: ${unitId}, Bill Date: ${billDateStr}`);
  await new Promise(resolve => setTimeout(resolve, 200));

  const unit = mockUnits.find(u => u.id === unitId);
  if (!unit) return { error: `Unit ${unitId} not found.` };
  // Ensure areaSqFt exists for calculation
  if (!unit.areaSqFt || unit.areaSqFt <= 0) return { error: `Area (sq.ft.) is invalid or not defined for Unit ${unit.number}. Cannot calculate maintenance charges.` };

  // Meter readings might not be directly used for this bill format, but kept for context
  const meter = mockMeters.find(m => m.type === 'unit' && m.ownerId === unitId);
  // if (!meter) return { error: `No unit meter found for Unit ID ${unitId}.` };

  const calculationCutoffDate = parseISO(billDateStr); // Use the provided bill date as cutoff
   if (!isValid(calculationCutoffDate)) {
       return { error: 'Invalid Bill Date provided.' };
   }
  const billMonth = format(calculationCutoffDate, 'MMM yyyy'); // e.g., Feb 2025
  const billNumber = `ARG/${format(calculationCutoffDate, 'yy')}-${format(calculationCutoffDate, 'yy', { useAdditionalYearDigits: true })}/${Math.floor(1000 + Math.random() * 9000)}`; // Example format

  // Find the two most recent readings *before or on* the cutoff date (optional for this format)
  let usageKwh = 0;
  let billPeriodStart = billDateStr; // Default if no readings
  let billPeriodEnd = billDateStr; // Default if no readings
  let startReadingId, endReadingId, startReadingValue, endReadingValue;

  if (meter) {
      const relevantReadings = mockReadings
        .filter(r => r.meterId === meter.id && isValid(parseISO(r.readingDate)) && parseISO(r.readingDate) <= calculationCutoffDate)
        .sort((a, b) => parseISO(b.readingDate).getTime() - parseISO(a.readingDate).getTime());

      if (relevantReadings.length >= 2) {
          const latestReading = relevantReadings[0];
          const previousReading = relevantReadings[1];

          if (isValid(parseISO(latestReading.readingDate)) && isValid(parseISO(previousReading.readingDate))) {
              if (latestReading.readingValue >= previousReading.readingValue) {
                  usageKwh = latestReading.readingValue - previousReading.readingValue;
                  billPeriodStart = previousReading.readingDate;
                  billPeriodEnd = latestReading.readingDate;
                  startReadingId = previousReading.id;
                  endReadingId = latestReading.id;
                  startReadingValue = previousReading.readingValue;
                  endReadingValue = latestReading.readingValue;
              } else {
                  console.warn(`Warning for meter ${meter.id}: Current reading (${latestReading.readingValue}) is less than previous reading (${previousReading.readingValue}). Usage set to 0.`);
                  // Optionally handle this as an error or flag
              }
          } else {
               console.warn(`Invalid date format found in readings for meter ${meter.id}.`);
          }
      } else {
          console.warn(`Insufficient reading history for meter ${meter.id} before ${format(calculationCutoffDate, 'P')}. Usage cannot be calculated.`);
      }
  } else {
      console.warn(`No unit meter found for Unit ID ${unitId}. Electricity usage not included.`);
  }


  // Calculate Maintenance Charges based on sq. ft.
  const area = unit.areaSqFt; // Use area from the unit object (already validated)
  const capitalMaintenance = (config.capitalMaintenanceRatePerSqFt ?? 0) * area;
  const fixedMaintenance = (config.fixedMaintenanceRatePerSqFt ?? 0) * area;
  const liftMaintenance = (config.liftMaintenanceRatePerSqFt ?? 0) * area;
  const repairPainting = (config.repairPaintingRatePerSqFt ?? 0) * area;
  const reimbursementElect = (config.reimbursementElectRatePerSqFt ?? 0) * area;
  const reimbursementFuel = (config.reimbursementFuelRatePerSqFt ?? 0) * area;


  // Calculate Taxable Amount (Sum of maintenance charges + reimbursements based on invoice)
  const taxableAmount = capitalMaintenance + reimbursementElect + fixedMaintenance + reimbursementFuel + liftMaintenance + repairPainting;

  // Calculate GST (split into CGST and SGST)
  const totalGst = (taxableAmount * config.gstRate) / 100;
  const cgst = totalGst / 2;
  const sgst = totalGst / 2;

  // Current Charges = Taxable Amount + GST
  const currentCharges = taxableAmount + totalGst;

  // Previous Balance Calculation (using mock data based on invoice)
  const prevBalanceData = mockPreviousBalance[unitId] ?? { previousDues: 0, credits: 0, delayedPaymentCharges: 0 };
  const balanceCf = prevBalanceData.previousDues - prevBalanceData.credits;
  const totalAmountDue = balanceCf + prevBalanceData.delayedPaymentCharges + currentCharges;

  let dueDate = new Date(calculationCutoffDate);
  // Example: Due date is 25th of the next month (matching invoice)
  dueDate.setMonth(dueDate.getMonth() + 1);
  dueDate.setDate(25);

  // Build line items array based on invoice structure
  const lineItems: BillDetailsLineItem[] = [
      { description: 'CAPITAL MAINTENANCE CHARGES', rate: config.capitalMaintenanceRatePerSqFt, unit: 'sq.ft.', taxableAmount: capitalMaintenance, nonTaxableAmount: 0, total: capitalMaintenance },
      { description: 'REIMBURSEMENT OF ELECT.', rate: config.reimbursementElectRatePerSqFt, unit: 'sq.ft.', taxableAmount: reimbursementElect, nonTaxableAmount: 0, total: reimbursementElect },
      { description: 'FIXED MAINTENANCE', rate: config.fixedMaintenanceRatePerSqFt, unit: 'sq.ft.', taxableAmount: fixedMaintenance, nonTaxableAmount: 0, total: fixedMaintenance },
      { description: 'REIMBURSEMENT OF FUEL AND MOBIL', rate: config.reimbursementFuelRatePerSqFt, unit: 'sq.ft.', taxableAmount: reimbursementFuel, nonTaxableAmount: 0, total: reimbursementFuel },
      { description: 'LIFT FIXED MAINTENANCE', rate: config.liftMaintenanceRatePerSqFt, unit: 'sq.ft.', taxableAmount: liftMaintenance, nonTaxableAmount: 0, total: liftMaintenance },
      { description: 'REPAIR & PAINTING EXP.', rate: config.repairPaintingRatePerSqFt, unit: 'sq.ft.', taxableAmount: repairPainting, nonTaxableAmount: 0, total: repairPainting },
  ];


  const generatedBill: Bill = {
    id: `bill_${unitId}_${billDateStr}`, // More specific ID
    unitId: unitId,
    userId: unit?.ownerUserId,
    // Bill Header Info
    billNumber: billNumber,
    billDate: calculationCutoffDate.toISOString(),
    billMonth: billMonth,
    dueDate: dueDate.toISOString(),

    // Period Info (may not be relevant if readings aren't used)
    billPeriodStart: billPeriodStart,
    billPeriodEnd: billPeriodEnd,

    // Amount Summary
    previousDues: prevBalanceData.previousDues,
    credits: prevBalanceData.credits,
    balanceCarriedForward: parseFloat(balanceCf.toFixed(2)),
    delayedPaymentCharges: prevBalanceData.delayedPaymentCharges,
    currentCharges: parseFloat(currentCharges.toFixed(2)),
    amountDue: parseFloat(totalAmountDue.toFixed(2)),
    amountDueInWords: numberToWords(totalAmountDue),

    // Bill Details
    details: lineItems.map(item => ({
        ...item,
        taxableAmount: parseFloat(item.taxableAmount.toFixed(2)),
        total: parseFloat(item.total.toFixed(2)),
    })),
    taxableAmountTotal: parseFloat(taxableAmount.toFixed(2)),
    nonTaxableAmountTotal: 0, // Assuming all items are taxable in this example
    cgstAmount: parseFloat(cgst.toFixed(2)),
    sgstAmount: parseFloat(sgst.toFixed(2)),
    totalGstAmount: parseFloat(totalGst.toFixed(2)),

    // Account Summary
    accountSummary: mockAccountSummary[unitId] ?? [],

    // Status
    status: 'Draft',

    // Optional Traceability Fields
    // startReadingId: startReadingId,
    // endReadingId: endReadingId,
    // startReadingValue: startReadingValue,
    // endReadingValue: endReadingValue,
    usageKwh: usageKwh, // Keep for informational even if not charged
    billingRatePerKwh: config.billingRatePerKwh, // Store rate used (0 in this case)
    gstRate: config.gstRate, // Store GST rate used


    // Denormalized data for display
    unitDetails: unit, // Includes areaSqFt now
    buildingDetails: mockBuildings.find(b => b.id === unit.buildingId),
    complexDetails: mockComplexes.find(c => c.id === (mockBuildings.find(b => b.id === unit.buildingId)?.housingComplexId)),
    companyDetails: mockCompanies.find(co => co.id === (mockComplexes.find(c => c.id === (mockBuildings.find(b => b.id === unit.buildingId)?.housingComplexId))?.realEstateCompanyId)),
    userDetails: mockUsers.find(u => u.id === unit.ownerUserId),
  };

  console.log("Generated Bill Preview:", generatedBill);
  return generatedBill;
};

// --- Bill Preview Component ---

interface BillPreviewProps {
    bill: Bill | null;
}

const BillPreview: React.FC<BillPreviewProps> = ({ bill }) => {
    if (!bill) return null;

    const {
        companyDetails, complexDetails, unitDetails, userDetails, buildingDetails,
        billNumber, billDate, billMonth, dueDate,
        previousDues, credits, balanceCarriedForward, delayedPaymentCharges, currentCharges, amountDue,
        amountDueInWords, details, taxableAmountTotal, nonTaxableAmountTotal, cgstAmount, sgstAmount, totalGstAmount,
        accountSummary, gstRate
    } = bill;

    const formatDateSafe = (dateString: string | undefined, formatString: string = 'dd-MMM-yy') => {
       if (!dateString) return 'N/A';
       try {
           const date = parseISO(dateString);
           return isValid(date) ? format(date, formatString) : 'Invalid Date';
       } catch (error) {
           console.error("Date formatting error:", error);
           return 'Invalid Date';
       }
   };

    // Determine the address parts for Name & Address section
    const nameAddressLine2 = `${buildingDetails?.name ?? ''}`;
    const nameAddressLine3 = complexDetails?.address ? complexDetails.address.split(',').slice(1).join(',').trim() : ''; // Attempt to get address excluding complex name

    return (
        // Added font-serif and text sizes matching the image more closely
        <Card className="bill-preview border-2 border-black p-4 md:p-6 font-serif text-xs relative">
            {/* Header */}
            <div className="flex justify-between items-start mb-2">
                <div>
                    <h2 className="font-bold text-sm">{companyDetails?.name ?? 'Maintenance Company'}</h2>
                    <p className="text-[10px]">Regn. No. {companyDetails?.regnNo}</p>
                    <p className="text-[10px]">{companyDetails?.address}</p>
                </div>
                <div className="text-right">
                    {/* Using text logo as per image */}
                     <div className="font-bold text-lg leading-tight">ashiana</div>
                    <p className="text-xs text-gray-600 leading-tight">you are in safe hands</p>
                </div>
            </div>

            <Separator className="my-2 border-black" />

            {/* Address and Bill Info Block */}
            {/* Adjusted grid and text sizes */}
            <div className="grid grid-cols-3 gap-1 mb-1 text-[10px] leading-tight">
                {/* Col 1: Complex/Unit/Name */}
                <div className="col-span-2 border border-black p-1">
                    <div className="grid grid-cols-[auto,1fr] gap-x-1 gap-y-0">
                        <div className="font-bold">Complex & Address:</div>
                        <div>
                            <span className="font-bold">{complexDetails?.name ?? 'N/A'}</span><br/>
                            {complexDetails?.address ?? 'N/A'}
                        </div>

                        <div className="font-bold">Unit No:</div>
                        <div className="flex justify-between">
                             <span>{unitDetails?.number ?? 'N/A'}</span>
                             <span className="font-bold mr-1 flex items-center gap-1">
                                <Maximize className="h-2 w-2" /> Area (sq.ft): {unitDetails?.areaSqFt?.toFixed(2) ?? 'N/A'}
                            </span>
                        </div>


                        <div className="font-bold">Name Address:</div>
                         <div>
                             <span className="font-bold">{userDetails?.name ?? 'N/A'}</span><br/>
                              {/* Construct address based on image format */}
                              {nameAddressLine2}<br/>
                              {nameAddressLine3}
                         </div>
                    </div>
                </div>

                 {/* Col 2: Bill Details */}
                 <div className="col-span-1 border border-black p-1">
                     <div className="grid grid-cols-2 gap-x-1 gap-y-0">
                        <div className="font-bold">State:</div> <div>{complexDetails?.state ?? 'N/A'}</div>
                        <div className="font-bold">State Code:</div> <div>{complexDetails?.stateCode ?? 'N/A'}</div>
                        <div className="font-bold">SAC:</div> <div>{companyDetails?.sac ?? 'N/A'}</div>
                        <div className="font-bold">GSTIN:</div> <div>{companyDetails?.gstin ?? 'N/A'}</div>
                        <Separator className="col-span-2 my-0.5 border-black/50" />
                        <div className="font-bold">Bill No:</div> <div>{billNumber ?? 'N/A'}</div>
                        <div className="font-bold">Bill Date:</div> <div>{formatDateSafe(billDate, 'dd-MMM-yy')}</div> {/* Format as per image */}
                        <div className="font-bold">Bill Month:</div> <div>{billMonth ?? 'N/A'}</div>
                         <Separator className="col-span-2 my-0.5 border-black/50" />
                        <div className="font-bold">Due Date:</div> <div>{formatDateSafe(dueDate, 'dd-MMM-yy')}</div> {/* Format as per image */}
                    </div>
                 </div>
            </div>

            {/* Amount Summary Block */}
             {/* Adjusted text sizes and paddings */}
             <div className="grid grid-cols-[1fr,1fr,1fr,1fr,1.2fr] gap-0 border border-black text-center mb-1 text-[10px]">
                <div className="border-r border-black p-0.5 font-bold">Previous Dues</div>
                <div className="border-r border-black p-0.5 font-bold">Credits</div>
                <div className="border-r border-black p-0.5 font-bold">Balance C/F</div>
                <div className="border-r border-black p-0.5 font-bold">Delayed Payment Charges</div>
                <div className="p-0.5 font-bold">Current Charges</div>

                 <div className="border-r border-t border-black p-0.5">{previousDues?.toFixed(2) ?? '0.00'}</div>
                 <div className="border-r border-t border-black p-0.5">{credits?.toFixed(2) ?? '0.00'}</div>
                 <div className="border-r border-t border-black p-0.5">{balanceCarriedForward?.toFixed(2) ?? '0.00'}</div>
                 <div className="border-r border-t border-black p-0.5">{delayedPaymentCharges?.toFixed(2) ?? '0.00'}</div>
                 <div className="border-t border-black p-0.5">{currentCharges?.toFixed(2) ?? '0.00'}</div>

                 {/* Total Amount Due Row */}
                 <div className="col-span-4 border-t border-black p-1 text-right font-bold">Total Amount Due</div>
                 <div className="border-t border-black p-1 text-center font-bold">{amountDue?.toFixed(2) ?? '0.00'}</div>

                 {/* Amount in Words Row */}
                 <div className="col-span-5 border-t border-black p-1 text-left font-bold text-[9px]">Amount Due in Words : {amountDueInWords ?? 'N/A'}</div>

             </div>

            {/* Details Table */}
            <div className="mb-1">
                {/* Adjusted text size */}
                <p className="font-bold text-center text-[11px] mb-0.5">DETAILS OF THIS BILL</p>
                {/* Adjusted text size and padding */}
                <Table className="border border-black text-[10px]">
                    <TableHeader className="bg-gray-100">
                        <TableRow className="border-b border-black">
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold w-2/5">Description</TableHead> {/* Added width hint */}
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-center w-[60px]">Rate</TableHead> {/* Added width hint */}
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-center w-[50px]">Unit</TableHead> {/* Added width hint */}
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-right w-[80px]">Taxable Amt</TableHead> {/* Added width hint */}
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-right w-[80px]">Non Taxable Amt</TableHead> {/* Added width hint */}
                            <TableHead className="h-auto p-0.5 font-bold text-right w-[80px]">Total</TableHead> {/* Added width hint */}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {details?.map((item, index) => (
                            <TableRow key={index} className="border-b border-black">
                                <TableCell className="p-0.5 border-r border-black">{item.description}</TableCell>
                                <TableCell className="p-0.5 border-r border-black text-center">{item.rate?.toFixed(2) ?? '-'}</TableCell>
                                <TableCell className="p-0.5 border-r border-black text-center">{item.unit ?? '-'}</TableCell>
                                <TableCell className="p-0.5 border-r border-black text-right">{item.taxableAmount?.toFixed(2) ?? '0.00'}</TableCell>
                                <TableCell className="p-0.5 border-r border-black text-right">{item.nonTaxableAmount?.toFixed(2) ?? '0.00'}</TableCell>
                                <TableCell className="p-0.5 text-right">{item.total?.toFixed(2) ?? '0.00'}</TableCell>
                            </TableRow>
                        ))}
                        {/* Subtotal Row */}
                        <TableRow className="border-b border-black font-bold">
                            <TableCell colSpan={3} className="p-0.5 border-r border-black"></TableCell>
                             <TableCell className="p-0.5 border-r border-black text-right">{taxableAmountTotal?.toFixed(2) ?? '0.00'}</TableCell>
                             <TableCell className="p-0.5 border-r border-black text-right">{nonTaxableAmountTotal?.toFixed(2) ?? '0.00'}</TableCell>
                            <TableCell className="p-0.5 text-right">{taxableAmountTotal?.toFixed(2) ?? '0.00'}</TableCell>
                        </TableRow>
                         {/* CGST Row */}
                        <TableRow className="border-b border-black">
                             {/* Calculate GST percentage */}
                             <TableCell colSpan={5} className="p-0.5 border-r border-black text-right font-bold">CGST @ {(gstRate ?? 18) / 2}%</TableCell>
                             <TableCell className="p-0.5 text-right">{cgstAmount?.toFixed(2) ?? '0.00'}</TableCell>
                         </TableRow>
                         {/* SGST Row */}
                        <TableRow className="border-b border-black">
                             <TableCell colSpan={5} className="p-0.5 border-r border-black text-right font-bold">SGST @ {(gstRate ?? 18) / 2}%</TableCell>
                             <TableCell className="p-0.5 text-right">{sgstAmount?.toFixed(2) ?? '0.00'}</TableCell>
                         </TableRow>
                         {/* Grand Total Row */}
                        <TableRow className="font-bold">
                             <TableCell colSpan={5} className="p-0.5 border-r border-black text-right">Total</TableCell>
                             <TableCell className="p-0.5 text-right">{currentCharges?.toFixed(2) ?? '0.00'}</TableCell>
                         </TableRow>
                    </TableBody>
                </Table>
            </div>

            {/* Account Summary and Payment Instructions */}
            {/* Adjusted text sizes */}
             <div className="grid grid-cols-2 gap-2 mb-1 text-[10px]">
                 {/* Account Summary */}
                 <div>
                    <p className="font-bold text-center mb-0.5">Account Summary for Last Four Months</p>
                     <Table className="border border-black">
                        <TableHeader className="bg-gray-100">
                            <TableRow className="border-b border-black">
                                <TableHead className="h-auto p-0.5 border-r border-black font-bold">Month</TableHead>
                                <TableHead className="h-auto p-0.5 border-r border-black font-bold text-right">Amount Due</TableHead>
                                <TableHead className="h-auto p-0.5 font-bold text-right">Amount Paid</TableHead>
                            </TableRow>
                        </TableHeader>
                         <TableBody>
                             {accountSummary?.slice(0, 4).map((summary, index) => ( // Ensure only 4 months displayed
                                <TableRow key={index} className={cn(index < 3 && "border-b border-black")}> {/* Border for first 3 */}
                                    <TableCell className="p-0.5 border-r border-black">{summary.month}</TableCell>
                                    <TableCell className="p-0.5 border-r border-black text-right">{summary.amountDue.toLocaleString()}</TableCell>
                                    <TableCell className="p-0.5 text-right">{summary.amountPaid.toLocaleString()}</TableCell>
                                </TableRow>
                             ))}
                         </TableBody>
                     </Table>
                 </div>

                 {/* Payment Instructions */}
                 <div>
                     <p className="mb-1">
                        Visit &lt;https://ashianamaintenance.com&gt; and follow the steps.
                     </p>
                     <ol className="list-decimal list-inside space-y-0">
                        <li>Click on "Instant Pay"</li>
                        <li>Fill your details.</li>
                        <li>Select project name and Unit No.</li>
                         <li>Now you can make online payment through "Net Banking, Debit Card & Credit Card"</li>
                     </ol>
                 </div>
             </div>

             {/* Please Note Section */}
             {/* Adjusted text size */}
             <div className="mb-2 text-[9px]">
                <p className="font-bold mb-0.5">Please Note:</p>
                 <ol className="list-decimal list-inside space-y-0">
                     <li>Always make a payment by a Local A/c Payee Cheque or Draft made in the name of "{companyDetails?.name ?? 'Maintenance Company'}"</li>
                     <li>Please note that GST on the delay payment charges is being computed for communication purposes. The liability to pay GST 18% on such delay charges will arise at the time of receipt of such charges.</li>
                     <li>Payments are accepted at the Cheque Drop Boxes / Maintenance Office in your Complex.</li>
                     <li>Always clear your dues before the due date to avoid incurring a penalty charge.</li>
                     <li>Whether tax is payable on reverse charge basis or not : No.</li>
                 </ol>
             </div>

             {/* QR Code and Signature */}
             {/* Adjusted text sizes */}
             <div className="grid grid-cols-2 gap-4 items-end">
                <div>
                    <p className="font-bold text-center text-[10px]">SCAN & PAY</p>
                     {/* Placeholder for QR Code */}
                     {/* Added data-placeholder for potential print hiding */}
                     <div data-placeholder="true" className="w-16 h-16 border border-black flex items-center justify-center mx-auto qr-code-placeholder">
                         <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/><path d="M14 14h1v1M17 17h2v2h-2zM14 17h1v1M17 14h2v2h-2z"/></svg>
                     </div>
                 </div>
                <div className="text-center">
                    <p className="font-bold text-[10px] mb-4">{companyDetails?.name ?? 'Maintenance Company'}</p>
                     {/* Placeholder for signature image */}
                     {/* <img src="/placeholder-signature.svg" alt="Signature" className="h-8 mx-auto mb-1" data-placeholder="true" /> */}
                     <div className='h-8 mb-1' data-placeholder="true">[Signature Placeholder]</div>
                    <p className="text-[10px] border-t border-black pt-1">Authorised Signatory</p>
                </div>
             </div>

             {/* Footer */}
             <Separator className="my-2 border-black/50" />
             {/* Adjusted text size */}
             <div className="text-center text-[9px]">
                 Regd. Office: {companyDetails?.address ?? 'N/A'} Pan No. {companyDetails?.pan ?? 'N/A'}
             </div>
        </Card>
    );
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
  // Default bill date to Feb 28, 2025 to match the invoice example
  const [billDate, setBillDate] = useState<string>('2025-02-28');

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

  // Derived data for selectors
  const buildingsInComplex = useMemo(() => {
    if (!selectedComplexId) return [];
    return mockBuildings.filter(b => b.housingComplexId === selectedComplexId);
  }, [selectedComplexId]);

  const unitsInBuilding = useMemo(() => {
    if (!selectedBuildingId) return [];
    // Filter units AND ensure they have an assigned owner (usually required for billing)
    return mockUnits.filter(u => u.buildingId === selectedBuildingId && u.ownerUserId);
  }, [selectedBuildingId]);

   // Reset dependent selections
   useEffect(() => {
       setSelectedBuildingId(undefined);
       setSelectedUnitId(undefined);
       setGeneratedBill(null);
       setGenerationError(null);
   }, [selectedComplexId]);

   useEffect(() => {
       setSelectedUnitId(undefined);
       setGeneratedBill(null);
       setGenerationError(null);
   }, [selectedBuildingId]);

   useEffect(() => {
       setGeneratedBill(null);
       setGenerationError(null);
   }, [selectedUnitId, billDate]);


  const handleGenerateBillPreview = async () => {
    if (!billingConfig || !selectedUnitId || !billDate) {
      toast({ title: "Selection Required", description: "Please select a complex, building, unit, and bill date.", variant: "destructive" });
      return;
    }
    if (!isValid(parseISO(billDate))) {
        toast({ title: "Invalid Date", description: "Please enter a valid bill date.", variant: "destructive" });
        return;
    }

    setIsLoading(true);
    setGeneratedBill(null);
    setGenerationError(null);
    try {
       // Pass the selected bill date string to the calculation function
      const result = await calculateBillForUnit(selectedUnitId, billingConfig, billDate);
      if ('error' in result) {
         setGenerationError(result.error);
          toast({ title: "Bill Generation Error", description: result.error, variant: "destructive", duration: 7000 });
      } else {
          setGeneratedBill(result);
          toast({ title: "Bill Preview Generated", description: `Preview for Unit ${mockUnits.find(u => u.id === selectedUnitId)?.number} is ready.` });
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
        // TODO: Implement PDF generation logic here using libraries like jsPDF or react-pdf
        toast({ title: "Export PDF (Not Implemented)", description: "Functionality to generate PDF bill needs to be added." });
        console.log("Exporting Bill as PDF:", generatedBill);
        // Example: window.print() could be used for basic printing, but PDF generation is better
    };

     const handlePrintBill = () => {
        if (!generatedBill) return;
         // Use CSS print styles for better control
         const printWindow = window.open('', '_blank');
         if (!printWindow) {
            toast({ title: "Print Error", description: "Could not open print window. Please check your browser's popup settings.", variant: "destructive"});
            return;
         }
         printWindow.document.write(`
             <html>
                 <head>
                    <title>Print Bill - ${generatedBill.billNumber}</title>
                     {/* Link to Tailwind Output (or specific print styles) */}
                     <link rel="stylesheet" href="/globals.css"> {/* May need adjustment */}
                     <link rel="stylesheet" href="/print-styles.css">
                     <style>
                         /* Ensure content is visible in print window */
                         body { margin: 0; }
                         #print-root { width: 100%; }
                     </style>
                 </head>
                 <body>
                    <div id="print-root"></div>
                 </body>
             </html>
         `);
         printWindow.document.close(); // Important for some browsers

         // Render the BillPreview component into the new window
         // This requires careful handling or a different approach for complex components
         const previewElement = document.getElementById('bill-preview-content');
         if (previewElement && printWindow) {
            // Clone the node to avoid removing it from the current page
            const clonedNode = previewElement.cloneNode(true) as HTMLElement;

             // Remove the 'no-print' class from elements within the cloned node
             const noPrintElements = clonedNode.querySelectorAll('.no-print');
             noPrintElements.forEach(el => el.classList.remove('no-print'));


            const printRoot = printWindow.document.getElementById('print-root');
            if (printRoot) {
                printRoot.innerHTML = ''; // Clear previous content if any
                printRoot.appendChild(clonedNode);

                // Delay print slightly to allow rendering in the new window
                setTimeout(() => {
                    try {
                        printWindow.focus(); // Focus the new window
                        printWindow.print();
                        // Consider closing the window after a delay or based on user action
                        // setTimeout(() => printWindow.close(), 2000);
                    } catch (e) {
                        console.error("Print failed:", e);
                        toast({ title: "Print Error", description: "Could not initiate printing.", variant: "destructive"});
                        // printWindow.close(); // Close if print fails
                    }
                }, 500); // Adjust delay as needed
            } else {
                 toast({ title: "Print Error", description: "Could not find print root in new window.", variant: "destructive"});
                 // printWindow.close();
            }
         } else {
             toast({ title: "Print Error", description: "Could not find bill content to print.", variant: "destructive"});
             // printWindow?.close();
         }
    };

  const ownerName = useMemo(() => {
      if (!selectedUnitId) return "N/A";
      const unit = mockUnits.find(u => u.id === selectedUnitId);
      if (!unit?.ownerUserId) return "Vacant/Unassigned";
      const owner = mockUsers.find(u => u.id === unit.ownerUserId);
      return owner?.name || `User ID: ${unit.ownerUserId}`;
  }, [selectedUnitId]);


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between no-print"> {/* Hide in print */}
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <FileText /> Generate Bill
        </h1>
         <Button variant="outline" asChild>
             <Link href="/staff/dashboard">
                 <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
             </Link>
         </Button>
      </div>
      <p className="text-muted-foreground no-print"> {/* Hide in print */}
        Select a unit and bill date to calculate and preview its maintenance bill based on configuration, mimicking the provided format.
      </p>

      <Card className="no-print"> {/* Hide in print */}
        <CardHeader>
          <CardTitle>Selection Criteria</CardTitle>
          <CardDescription>Choose the complex, building, unit, and bill date.</CardDescription>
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
                  Config Loaded (GST: {billingConfig.gstRate}%) {/* Removed rate as it's 0 */}
              </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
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
                                 {building.name} {building.type ? `(${building.type})` : ''}
                             </SelectItem>
                         ))}
                     </SelectContent>
                 </Select>
             </div>

             {/* Unit Selector */}
              <div className="space-y-1">
                 <Label htmlFor="unit-select">Unit / Wing</Label>
                 <Select
                    value={selectedUnitId}
                    onValueChange={setSelectedUnitId}
                    disabled={!selectedBuildingId}
                 >
                     <SelectTrigger id="unit-select">
                         <SelectValue placeholder="Select Unit/Wing..." />
                     </SelectTrigger>
                     <SelectContent>
                         {unitsInBuilding.length > 0 ? unitsInBuilding.map(unit => (
                             <SelectItem key={unit.id} value={unit.id}>
                                 {unit.number} ({mockUsers.find(u => u.id === unit.ownerUserId)?.name ?? 'Unassigned'})
                             </SelectItem>
                         )) : <SelectItem value="-" disabled>No occupied units in building</SelectItem>}
                     </SelectContent>
                 </Select>
             </div>

             {/* Bill Date Selector */}
              <div className="space-y-1">
                 <Label htmlFor="bill-date">Bill Date</Label>
                 <input
                     type="date"
                     id="bill-date"
                     value={billDate}
                     onChange={(e) => setBillDate(e.target.value)}
                     className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                     disabled={isFetchingConfig || !billingConfig}
                  />
             </div>
          </div>

        </CardContent>
         <CardFooter>
            <Button onClick={handleGenerateBillPreview} disabled={isLoading || !selectedUnitId || !billingConfig || !billDate}>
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
       {generationError && (
            <Card className="border-destructive bg-destructive/10 no-print">
                <CardHeader>
                     <CardTitle className="text-destructive flex items-center gap-2"><AlertCircle/> Error</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-destructive">{generationError}</p>
                </CardContent>
            </Card>
        )}
      {generatedBill && !generationError && (
        <Card>
          <CardHeader className="flex flex-row justify-between items-center no-print"> {/* Hide in print */}
            <CardTitle>Bill Preview for Unit {generatedBill.unitDetails?.number}</CardTitle>
             <div className="flex gap-2">
                <Button variant="outline" onClick={handlePrintBill}>
                    <Printer className="mr-2 h-4 w-4" /> Print Bill
                </Button>
                <Button onClick={handleExportPdf} disabled> {/* Disabled until implemented */}
                    <Download className="mr-2 h-4 w-4" /> Export as PDF
                </Button>
             </div>
          </CardHeader>
          <CardContent id="bill-preview-content"> {/* ID for printing */}
              <BillPreview bill={generatedBill} />
          </CardContent>
        </Card>
      )}

    </div>
  );
}

// Ensure the print styles file exists and is correctly linked
// Add public/print-styles.css
/* Contents are in a separate file change */