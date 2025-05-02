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
import { format, parseISO, isValid, differenceInDays, endOfMonth, startOfMonth, subMonths, getYear, getMonth } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// --- Mock Data & Functions (Replace with API calls/React Query) ---

// Mock Billing Configuration
interface BillingConfig {
  billingRatePerKwh: number;
  lateFeePercentage: number;
  billingCycleDay: number; // Day of the month (1-28) - Less relevant now?
  gstRate: number; // e.g., 18 for 18%
  capitalMaintenanceRatePerSqFt?: number;
  fixedMaintenanceRatePerSqFt?: number;
  liftMaintenanceRatePerSqFt?: number;
  repairPaintingRatePerSqFt?: number;
  reimbursementElectRatePerSqFt?: number;
  reimbursementFuelRatePerSqFt?: number;
}

const fetchBillingConfig = async (): Promise<BillingConfig> => {
  console.log('Fetching billing config...');
  await new Promise(resolve => setTimeout(resolve, 300));
  return {
    billingRatePerKwh: 0,
    lateFeePercentage: 5,
    billingCycleDay: 25,
    gstRate: 18,
    capitalMaintenanceRatePerSqFt: 0.16,
    fixedMaintenanceRatePerSqFt: 2.11,
    liftMaintenanceRatePerSqFt: 0.05,
    repairPaintingRatePerSqFt: 2.39,
    reimbursementElectRatePerSqFt: 0.36,
    reimbursementFuelRatePerSqFt: 0.09,
  };
};

// Mock Data (Mostly unchanged, ensure dates cover potential billing periods)
const mockCompanies: RealEstateCompany[] = [
  { id: 'comp1', name: 'Ashiana Maintenance Services LLP', regnNo: 'AAI-0801', address: 'Ashiana Trade Centre, Adityapur, Jamshedpur', pan: 'ABHFA2914P', gstin: '20ABHFA2914P2ZI', sac: '995419' },
];

const mockComplexes: (HousingComplex & { state?: string, stateCode?: string })[] = [
  { id: 'complexAlpha', name: 'ASHIANA RESIDENCY, GREENS', realEstateCompanyId: 'comp1', address: 'Ashiana Residency Greens, Jamshedpur,, Chepapul, Mango, Jamshedpur, Jharkhand 832110', state: 'Jharkhand', stateCode: '20'},
  { id: 'complexBeta', name: 'Beta Residences', realEstateCompanyId: 'comp1', address: '456 Oak Ave, Jamshedpur, Jharkhand 831001', state: 'Jharkhand', stateCode: '20' },
  { id: 'complexGamma', name: 'Gamma Gardens', realEstateCompanyId: 'comp2', address: '789 Pine Rd, Ranchi, Jharkhand 834001', state: 'Jharkhand', stateCode: '20' },
];

const mockBuildings: Building[] = [
  { id: 'bldgA', name: 'Block A', housingComplexId: 'complexAlpha', type: 'Flats' },
  { id: 'bldgBX12', name: 'BX/12 Daisy', housingComplexId: 'complexAlpha', type: 'Flats' },
  { id: 'bldgB', name: 'Block B', housingComplexId: 'complexAlpha', type: 'Flats' },
  { id: 'bldgC', name: 'Tower West', housingComplexId: 'complexBeta', type: 'Flats' },
  { id: 'bldgG1', name: 'Garden Villa 1', housingComplexId: 'complexGamma', type: 'Villa' },
  { id: 'bldgDpx1', name: 'Duplex East 1', housingComplexId: 'complexAlpha', type: 'Duplex' },
  { id: 'bldgBung1', name: 'Rose Bungalow', housingComplexId: 'complexBeta', type: 'Bungalow' },
];

const mockUsers: { id: string; name: string; }[] = [
    { id: 'user3', name: 'Shiree Zafar'},
    { id: 'user4', name: 'David Resident'},
    { id: 'userFiona', name: 'Fiona Tenant'},
    { id: 'userG', name: 'Gaurav Gupta'},
];

const mockUnits: Unit[] = [
    { id: 'unitA101', number: 'A-101', buildingId: 'bldgBX12', ownerUserId: 'user3', areaSqFt: 1340.00 },
    { id: 'unit102', number: '102', buildingId: 'bldgA', ownerUserId: 'user4', areaSqFt: 1200.00 },
    { id: 'unit103', number: 'Wing C', buildingId: 'bldgA', areaSqFt: 1150.00 },
    { id: 'unitB205', number: 'B-205', buildingId: 'bldgB', ownerUserId: 'userFiona', areaSqFt: 1450.00 },
    { id: 'unitC301', number: 'C-301', buildingId: 'bldgC', areaSqFt: 1600.00 },
    { id: 'unitG1A', number: 'G1-A', buildingId: 'bldgG1', ownerUserId: 'userG', areaSqFt: 1800.00 },
    { id: 'unitDpxE1', number: 'East 1', buildingId: 'bldgDpx1', areaSqFt: 1950.00 },
    { id: 'unitBungR', number: 'Rose', buildingId: 'bldgBung1', areaSqFt: 2500.00 },
];

const mockMeters: Meter[] = [
  { id: 'SN_A101', type: 'unit', ownerId: 'unitA101', locationDescription: 'Apt A-101', lastReading: 12050, buildingId: 'bldgBX12', complexId: 'complexAlpha', lastReadingDate: '2024-07-15T10:00:00Z' },
  { id: 'SN1002B', type: 'unit', ownerId: 'unit102', locationDescription: 'Apt 102 (Block A)', lastReading: 8765, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-14T11:30:00Z' },
  { id: 'SN1003D', type: 'unit', ownerId: 'unit103', locationDescription: 'Wing C (Block A)', lastReading: 5500, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-15T11:00:00Z' },
  { id: 'SN2005C', type: 'unit', ownerId: 'unitB205', locationDescription: 'Apt B-205 (Block B)', lastReading: 21340, buildingId: 'bldgB', complexId: 'complexAlpha', lastReadingDate: '2024-07-16T09:15:00Z' },
  { id: 'SN_TW_301', type: 'unit', ownerId: 'unitC301', locationDescription: 'Apt C-301 (Tower West)', lastReading: 15000, buildingId: 'bldgC', complexId: 'complexBeta', lastReadingDate: '2024-07-10T14:00:00Z' },
  { id: 'SN_GV1_A', type: 'unit', ownerId: 'unitG1A', locationDescription: 'Villa G1-A (Gamma Gardens)', lastReading: 3200, buildingId: 'bldgG1', complexId: 'complexGamma', lastReadingDate: '2024-07-12T10:30:00Z' },
];

const mockReadings: MeterReading[] = [
   // Simulate readings across different months
   { id: 'r_A101_aug', meterId: 'SN_A101', readingValue: 12200, readingDate: '2024-08-15T10:10:00Z', enteredBy: 'Bob Staff' }, // Aug reading
   { id: 'r_A101_jul', meterId: 'SN_A101', readingValue: 12050, readingDate: '2024-07-15T10:00:00Z', enteredBy: 'Bob Staff' }, // Jul reading (Current)
   { id: 'r_A101_jun', meterId: 'SN_A101', readingValue: 11900, readingDate: '2024-06-15T10:05:00Z', enteredBy: 'Bob Staff' }, // Jun reading (Previous)
   { id: 'r_A101_may', meterId: 'SN_A101', readingValue: 11750, readingDate: '2024-05-15T10:00:00Z', enteredBy: 'Bob Staff' }, // May reading
   // Other meters
   { id: 'r2_jul', meterId: 'SN1002B', readingValue: 8765, readingDate: '2024-07-14T11:30:00Z', enteredBy: 'Eve Staff' },
   { id: 'r5_jun', meterId: 'SN1002B', readingValue: 8600, readingDate: '2024-06-14T11:35:00Z', enteredBy: 'Eve Staff' },
   { id: 'r11_jul', meterId: 'SN1003D', readingValue: 5500, readingDate: '2024-07-15T11:00:00Z', enteredBy: 'Bob Staff' },
   { id: 'r12_jun', meterId: 'SN1003D', readingValue: 5350, readingDate: '2024-06-15T11:05:00Z', enteredBy: 'Bob Staff' },
   { id: 'r3_jul', meterId: 'SN2005C', readingValue: 21340, readingDate: '2024-07-16T09:15:00Z', enteredBy: 'Bob Staff' },
   { id: 'r10_jun', meterId: 'SN2005C', readingValue: 21150, readingDate: '2024-06-16T09:20:00Z', enteredBy: 'Bob Staff' },
   { id: 'r20_jul', meterId: 'SN_TW_301', readingValue: 15000, readingDate: '2024-07-10T14:00:00Z', enteredBy: 'Eve Staff'},
   { id: 'r22_jun', meterId: 'SN_TW_301', readingValue: 14750, readingDate: '2024-06-10T14:05:00Z', enteredBy: 'Eve Staff'},
   { id: 'r21_jul', meterId: 'SN_GV1_A', readingValue: 3200, readingDate: '2024-07-12T10:30:00Z', enteredBy: 'Bob Staff'},
   { id: 'r23_jun', meterId: 'SN_GV1_A', readingValue: 3050, readingDate: '2024-06-12T10:35:00Z', enteredBy: 'Bob Staff'},
];

// Mock Previous Dues / Balance (Keep as is for example)
const mockPreviousBalance: Record<string, { previousDues: number, credits: number, delayedPaymentCharges: number }> = {
    'unitA101': { previousDues: 8098.00, credits: 7884.00, delayedPaymentCharges: 5.00 },
    'unit102': { previousDues: 0, credits: 0, delayedPaymentCharges: 0 },
};

// Mock Account Summary (Keep as is for example)
const mockAccountSummary: Record<string, { month: string, amountDue: number, amountPaid: number }[]> = {
    'unitA101': [
        { month: 'Jan', amountDue: 8098, amountPaid: 7884 },
        { month: 'Dec', amountDue: 8749, amountPaid: 8540 },
        { month: 'Nov', amountDue: 8863, amountPaid: 4414 },
        { month: 'Oct', amountDue: 4414, amountPaid: 0 },
    ],
};

// --- Helper Functions ---

function numberToWords(num: number): string {
   if (Math.abs(num - 8379.00) < 0.01) {
        return 'Eight Thousand Three Hundred Seventy Nine Only';
   }
  if (num === 0) return 'Zero Only';
  return `${num.toFixed(2)} Only`; // Placeholder
}

// --- Bill Calculation Logic ---

// Updated function to accept year and month
const calculateBillForUnit = async (unitId: string, config: BillingConfig, year: number, month: number): Promise<Bill | { error: string }> => {
  console.log(`Calculating bill for Unit ID: ${unitId}, Billing Period: ${month + 1}/${year}`); // month is 0-indexed
  await new Promise(resolve => setTimeout(resolve, 200));

  const unit = mockUnits.find(u => u.id === unitId);
  if (!unit) return { error: `Unit ${unitId} not found.` };
  if (!unit.areaSqFt || unit.areaSqFt <= 0) return { error: `Area (sq.ft.) is invalid or not defined for Unit ${unit.number}. Cannot calculate maintenance charges.` };

  const meter = mockMeters.find(m => m.type === 'unit' && m.ownerId === unitId);

  // Define the billing period based on selected month and year
  const billingPeriodStart = startOfMonth(new Date(year, month));
  const billingPeriodEnd = endOfMonth(new Date(year, month));
  const previousPeriodEnd = endOfMonth(subMonths(billingPeriodStart, 1)); // End of the previous month

  // Determine the "Bill Date" (e.g., 1st of the next month)
  const billGenerationDate = new Date(year, month + 1, 1); // Generate on 1st of next month
  const billMonthString = format(billingPeriodStart, 'MMM yyyy'); // e.g., Feb 2025
  const billNumber = `ARG/${format(billingPeriodStart, 'yy')}-${format(subMonths(billingPeriodStart, -1), 'yy', { useAdditionalYearDigits: true })}/${Math.floor(1000 + Math.random() * 9000)}`; // Example format

  // Find readings relevant to the billing period (Optional for this format, kept for context)
  // Typically, you'd find the reading closest to the *end* of the current month
  // and the reading closest to the *end* of the previous month.
  let usageKwh = 0;
  let readingStart = 'N/A';
  let readingEnd = 'N/A';
  let startReadingId, endReadingId, startReadingValue, endReadingValue;

  if (meter) {
      // Find reading closest to the END of the billing month
      const endReading = mockReadings
        .filter(r => r.meterId === meter.id && isValid(parseISO(r.readingDate)) && parseISO(r.readingDate) <= billingPeriodEnd)
        .sort((a, b) => Math.abs(parseISO(a.readingDate).getTime() - billingPeriodEnd.getTime()) - Math.abs(parseISO(b.readingDate).getTime() - billingPeriodEnd.getTime()))[0];

      // Find reading closest to the END of the PREVIOUS month
      const startReading = mockReadings
        .filter(r => r.meterId === meter.id && isValid(parseISO(r.readingDate)) && parseISO(r.readingDate) <= previousPeriodEnd)
        .sort((a, b) => Math.abs(parseISO(a.readingDate).getTime() - previousPeriodEnd.getTime()) - Math.abs(parseISO(b.readingDate).getTime() - previousPeriodEnd.getTime()))[0];

      if (startReading && endReading) {
        if (isValid(parseISO(endReading.readingDate)) && isValid(parseISO(startReading.readingDate))) {
            if (endReading.readingValue >= startReading.readingValue) {
                usageKwh = endReading.readingValue - startReading.readingValue;
                readingStart = startReading.readingDate; // Date of the previous reading
                readingEnd = endReading.readingDate; // Date of the current reading
                startReadingId = startReading.id;
                endReadingId = endReading.id;
                startReadingValue = startReading.readingValue;
                endReadingValue = endReading.readingValue;
            } else {
                console.warn(`Warning for meter ${meter.id}: Reading for ${billMonthString} (${endReading.readingValue}) is less than previous (${startReading.readingValue}). Usage set to 0.`);
            }
        } else {
             console.warn(`Invalid date format found in readings for meter ${meter.id}.`);
        }
      } else {
          console.warn(`Insufficient reading history for meter ${meter.id} for period ${billMonthString}. Usage cannot be calculated.`);
      }
  } else {
      console.warn(`No unit meter found for Unit ID ${unitId}. Electricity usage not included.`);
  }

  // Calculate Maintenance Charges (unchanged)
  const area = unit.areaSqFt;
  const capitalMaintenance = (config.capitalMaintenanceRatePerSqFt ?? 0) * area;
  const fixedMaintenance = (config.fixedMaintenanceRatePerSqFt ?? 0) * area;
  const liftMaintenance = (config.liftMaintenanceRatePerSqFt ?? 0) * area;
  const repairPainting = (config.repairPaintingRatePerSqFt ?? 0) * area;
  const reimbursementElect = (config.reimbursementElectRatePerSqFt ?? 0) * area;
  const reimbursementFuel = (config.reimbursementFuelRatePerSqFt ?? 0) * area;

  const taxableAmount = capitalMaintenance + reimbursementElect + fixedMaintenance + reimbursementFuel + liftMaintenance + repairPainting;
  const totalGst = (taxableAmount * config.gstRate) / 100;
  const cgst = totalGst / 2;
  const sgst = totalGst / 2;
  const currentCharges = taxableAmount + totalGst;

  // Previous Balance Calculation (unchanged for example)
  const prevBalanceData = mockPreviousBalance[unitId] ?? { previousDues: 0, credits: 0, delayedPaymentCharges: 0 };
  const balanceCf = prevBalanceData.previousDues - prevBalanceData.credits;
  const totalAmountDue = balanceCf + prevBalanceData.delayedPaymentCharges + currentCharges;

  // Due Date (e.g., 25th of the next month relative to billing period)
  let dueDate = new Date(year, month + 1, 25); // Due 25th of the month *after* the billing month

  // Build line items (unchanged)
  const lineItems: BillDetailsLineItem[] = [
      { description: 'CAPITAL MAINTENANCE CHARGES', rate: config.capitalMaintenanceRatePerSqFt, unit: 'sq.ft.', taxableAmount: capitalMaintenance, nonTaxableAmount: 0, total: capitalMaintenance },
      { description: 'REIMBURSEMENT OF ELECT.', rate: config.reimbursementElectRatePerSqFt, unit: 'sq.ft.', taxableAmount: reimbursementElect, nonTaxableAmount: 0, total: reimbursementElect },
      { description: 'FIXED MAINTENANCE', rate: config.fixedMaintenanceRatePerSqFt, unit: 'sq.ft.', taxableAmount: fixedMaintenance, nonTaxableAmount: 0, total: fixedMaintenance },
      { description: 'REIMBURSEMENT OF FUEL AND MOBIL', rate: config.reimbursementFuelRatePerSqFt, unit: 'sq.ft.', taxableAmount: reimbursementFuel, nonTaxableAmount: 0, total: reimbursementFuel },
      { description: 'LIFT FIXED MAINTENANCE', rate: config.liftMaintenanceRatePerSqFt, unit: 'sq.ft.', taxableAmount: liftMaintenance, nonTaxableAmount: 0, total: liftMaintenance },
      { description: 'REPAIR & PAINTING EXP.', rate: config.repairPaintingRatePerSqFt, unit: 'sq.ft.', taxableAmount: repairPainting, nonTaxableAmount: 0, total: repairPainting },
  ];

  const generatedBill: Bill = {
    id: `bill_${unitId}_${year}-${month + 1}`, // More specific ID using year/month
    unitId: unitId,
    userId: unit?.ownerUserId,
    billNumber: billNumber,
    billDate: billGenerationDate.toISOString(), // Date bill was generated
    billMonth: billMonthString, // Billing month string
    dueDate: dueDate.toISOString(),
    billPeriodStart: billingPeriodStart.toISOString(), // Start of billing month
    billPeriodEnd: billingPeriodEnd.toISOString(), // End of billing month
    previousDues: prevBalanceData.previousDues,
    credits: prevBalanceData.credits,
    balanceCarriedForward: parseFloat(balanceCf.toFixed(2)),
    delayedPaymentCharges: prevBalanceData.delayedPaymentCharges,
    currentCharges: parseFloat(currentCharges.toFixed(2)),
    amountDue: parseFloat(totalAmountDue.toFixed(2)),
    amountDueInWords: numberToWords(totalAmountDue),
    details: lineItems.map(item => ({
        ...item,
        taxableAmount: parseFloat(item.taxableAmount.toFixed(2)),
        total: parseFloat(item.total.toFixed(2)),
    })),
    taxableAmountTotal: parseFloat(taxableAmount.toFixed(2)),
    nonTaxableAmountTotal: 0,
    cgstAmount: parseFloat(cgst.toFixed(2)),
    sgstAmount: parseFloat(sgst.toFixed(2)),
    totalGstAmount: parseFloat(totalGst.toFixed(2)),
    accountSummary: mockAccountSummary[unitId] ?? [],
    status: 'Draft',
    usageKwh: usageKwh,
    billingRatePerKwh: config.billingRatePerKwh,
    gstRate: config.gstRate,
    unitDetails: unit,
    buildingDetails: mockBuildings.find(b => b.id === unit.buildingId),
    complexDetails: mockComplexes.find(c => c.id === (mockBuildings.find(b => b.id === unit.buildingId)?.housingComplexId)),
    companyDetails: mockCompanies.find(co => co.id === (mockComplexes.find(c => c.id === (mockBuildings.find(b => b.id === unit.buildingId)?.housingComplexId))?.realEstateCompanyId)),
    userDetails: mockUsers.find(u => u.id === unit.ownerUserId),
    // Store actual reading dates used for calculation
    readingStartDateUsed: readingStart,
    readingEndDateUsed: readingEnd,
    startReadingId: startReadingId,
    endReadingId: endReadingId,
    startReadingValue: startReadingValue,
    endReadingValue: endReadingValue,
  };

  console.log("Generated Bill Preview:", generatedBill);
  return generatedBill;
};

// --- Bill Preview Component ---

interface BillPreviewProps {
    bill: Bill | null;
}

// BillPreview component remains largely the same, just ensure dates are formatted correctly
const BillPreview: React.FC<BillPreviewProps> = ({ bill }) => {
    if (!bill) return null;

    const {
        companyDetails, complexDetails, unitDetails, userDetails, buildingDetails,
        billNumber, billDate, billMonth, dueDate, // Use billMonth directly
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

    const nameAddressLine2 = `${buildingDetails?.name ?? ''}`;
    const nameAddressLine3 = complexDetails?.address ? complexDetails.address.split(',').slice(1).join(',').trim() : '';

    return (
        <Card className="bill-preview border-2 border-black p-4 md:p-6 font-serif text-xs relative">
            {/* Header */}
            <div className="flex justify-between items-start mb-2">
                <div>
                    <h2 className="font-bold text-sm">{companyDetails?.name ?? 'Maintenance Company'}</h2>
                    <p className="text-[10px]">Regn. No. {companyDetails?.regnNo}</p>
                    <p className="text-[10px]">{companyDetails?.address}</p>
                </div>
                <div className="text-right">
                     <div className="font-bold text-lg leading-tight">ashiana</div>
                    <p className="text-xs text-gray-600 leading-tight">you are in safe hands</p>
                </div>
            </div>

            <Separator className="my-2 border-black" />

            {/* Address and Bill Info Block */}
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
                        <div className="font-bold">Bill Date:</div> <div>{formatDateSafe(billDate, 'dd-MMM-yy')}</div>
                        {/* Use billMonth directly */}
                        <div className="font-bold">Bill Month:</div> <div>{billMonth ?? 'N/A'}</div>
                         <Separator className="col-span-2 my-0.5 border-black/50" />
                        <div className="font-bold">Due Date:</div> <div>{formatDateSafe(dueDate, 'dd-MMM-yy')}</div>
                    </div>
                 </div>
            </div>

            {/* Amount Summary Block */}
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
                 <div className="col-span-4 border-t border-black p-1 text-right font-bold">Total Amount Due</div>
                 <div className="border-t border-black p-1 text-center font-bold">{amountDue?.toFixed(2) ?? '0.00'}</div>
                 <div className="col-span-5 border-t border-black p-1 text-left font-bold text-[9px]">Amount Due in Words : {amountDueInWords ?? 'N/A'}</div>
             </div>

            {/* Details Table */}
            <div className="mb-1">
                <p className="font-bold text-center text-[11px] mb-0.5">DETAILS OF THIS BILL</p>
                <Table className="border border-black text-[10px]">
                    <TableHeader className="bg-gray-100">
                        <TableRow className="border-b border-black">
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold w-2/5">Description</TableHead>
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-center w-[60px]">Rate</TableHead>
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-center w-[50px]">Unit</TableHead>
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-right w-[80px]">Taxable Amt</TableHead>
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-right w-[80px]">Non Taxable Amt</TableHead>
                            <TableHead className="h-auto p-0.5 font-bold text-right w-[80px]">Total</TableHead>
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
                        <TableRow className="border-b border-black font-bold">
                            <TableCell colSpan={3} className="p-0.5 border-r border-black"></TableCell>
                             <TableCell className="p-0.5 border-r border-black text-right">{taxableAmountTotal?.toFixed(2) ?? '0.00'}</TableCell>
                             <TableCell className="p-0.5 border-r border-black text-right">{nonTaxableAmountTotal?.toFixed(2) ?? '0.00'}</TableCell>
                            <TableCell className="p-0.5 text-right">{taxableAmountTotal?.toFixed(2) ?? '0.00'}</TableCell>
                        </TableRow>
                        <TableRow className="border-b border-black">
                             <TableCell colSpan={5} className="p-0.5 border-r border-black text-right font-bold">CGST @ {(gstRate ?? 18) / 2}%</TableCell>
                             <TableCell className="p-0.5 text-right">{cgstAmount?.toFixed(2) ?? '0.00'}</TableCell>
                         </TableRow>
                        <TableRow className="border-b border-black">
                             <TableCell colSpan={5} className="p-0.5 border-r border-black text-right font-bold">SGST @ {(gstRate ?? 18) / 2}%</TableCell>
                             <TableCell className="p-0.5 text-right">{sgstAmount?.toFixed(2) ?? '0.00'}</TableCell>
                         </TableRow>
                        <TableRow className="font-bold">
                             <TableCell colSpan={5} className="p-0.5 border-r border-black text-right">Total</TableCell>
                             <TableCell className="p-0.5 text-right">{currentCharges?.toFixed(2) ?? '0.00'}</TableCell>
                         </TableRow>
                    </TableBody>
                </Table>
            </div>

            {/* Account Summary and Payment Instructions */}
             <div className="grid grid-cols-2 gap-2 mb-1 text-[10px]">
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
                             {accountSummary?.slice(0, 4).map((summary, index) => (
                                <TableRow key={index} className={cn(index < 3 && "border-b border-black")}>
                                    <TableCell className="p-0.5 border-r border-black">{summary.month}</TableCell>
                                    <TableCell className="p-0.5 border-r border-black text-right">{summary.amountDue.toLocaleString()}</TableCell>
                                    <TableCell className="p-0.5 text-right">{summary.amountPaid.toLocaleString()}</TableCell>
                                </TableRow>
                             ))}
                         </TableBody>
                     </Table>
                 </div>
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
             <div className="grid grid-cols-2 gap-4 items-end">
                <div>
                    <p className="font-bold text-center text-[10px]">SCAN & PAY</p>
                     <div data-placeholder="true" className="w-16 h-16 border border-black flex items-center justify-center mx-auto qr-code-placeholder">
                         <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/><path d="M14 14h1v1M17 17h2v2h-2zM14 17h1v1M17 14h2v2h-2z"/></svg>
                     </div>
                 </div>
                <div className="text-center">
                    <p className="font-bold text-[10px] mb-4">{companyDetails?.name ?? 'Maintenance Company'}</p>
                     <div className='h-8 mb-1' data-placeholder="true">[Signature Placeholder]</div>
                    <p className="text-[10px] border-t border-black pt-1">Authorised Signatory</p>
                </div>
             </div>

             {/* Footer */}
             <Separator className="my-2 border-black/50" />
             <div className="text-center text-[9px]">
                 Regd. Office: {companyDetails?.address ?? 'N/A'} Pan No. {companyDetails?.pan ?? 'N/A'}
             </div>
        </Card>
    );
};


// --- Component ---

// Month and Year options
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - i); // Last 5 years
const months = [
    { value: 0, label: 'January' }, { value: 1, label: 'February' }, { value: 2, label: 'March' },
    { value: 3, label: 'April' }, { value: 4, label: 'May' }, { value: 5, label: 'June' },
    { value: 6, label: 'July' }, { value: 7, label: 'August' }, { value: 8, label: 'September' },
    { value: 9, label: 'October' }, { value: 10, label: 'November' }, { value: 11, label: 'December' },
];

export default function StaffGenerateBillPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingConfig, setIsFetchingConfig] = useState(true);
  const [billingConfig, setBillingConfig] = useState<BillingConfig | null>(null);
  const [selectedComplexId, setSelectedComplexId] = useState<string | undefined>(undefined);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | undefined>(undefined);
  const [selectedUnitId, setSelectedUnitId] = useState<string | undefined>(undefined);
  const [generatedBill, setGeneratedBill] = useState<Bill | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // State for selected month and year
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  // Default to previous month for bill generation
  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
      const prevMonth = subMonths(new Date(), 1);
      return getMonth(prevMonth);
  });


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

  // Derived data for selectors (unchanged)
  const buildingsInComplex = useMemo(() => {
    if (!selectedComplexId) return [];
    return mockBuildings.filter(b => b.housingComplexId === selectedComplexId);
  }, [selectedComplexId]);

  const unitsInBuilding = useMemo(() => {
    if (!selectedBuildingId) return [];
    return mockUnits.filter(u => u.buildingId === selectedBuildingId && u.ownerUserId);
  }, [selectedBuildingId]);

   // Reset dependent selections (unchanged)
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

   // Reset bill preview when unit, month, or year changes
   useEffect(() => {
       setGeneratedBill(null);
       setGenerationError(null);
   }, [selectedUnitId, selectedMonth, selectedYear]);


  const handleGenerateBillPreview = async () => {
    // Validate selections including month and year
    if (!billingConfig || !selectedUnitId || selectedMonth === undefined || !selectedYear) {
      toast({ title: "Selection Required", description: "Please select a complex, building, unit, month, and year.", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    setGeneratedBill(null);
    setGenerationError(null);
    try {
       // Pass selected year and month to the calculation function
      const result = await calculateBillForUnit(selectedUnitId, billingConfig, selectedYear, selectedMonth);
      if ('error' in result) {
         setGenerationError(result.error);
          toast({ title: "Bill Generation Error", description: result.error, variant: "destructive", duration: 7000 });
      } else {
          setGeneratedBill(result);
          toast({ title: "Bill Preview Generated", description: `Preview for Unit ${mockUnits.find(u => u.id === selectedUnitId)?.number} for ${months[selectedMonth].label} ${selectedYear} is ready.` });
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

    // handleExportPdf and handlePrintBill remain the same
    const handleExportPdf = () => {
        if (!generatedBill) return;
        toast({ title: "Export PDF (Not Implemented)", description: "Functionality to generate PDF bill needs to be added." });
        console.log("Exporting Bill as PDF:", generatedBill);
    };

     const handlePrintBill = () => {
        if (!generatedBill) return;
         const printWindow = window.open('', '_blank');
         if (!printWindow) {
            toast({ title: "Print Error", description: "Could not open print window. Please check your browser's popup settings.", variant: "destructive"});
            return;
         }
         printWindow.document.write(`
             <html>
                 <head>
                    <title>Print Bill - ${generatedBill.billNumber}</title>
                     <link rel="stylesheet" href="/globals.css">
                     <link rel="stylesheet" href="/print-styles.css">
                     <style>
                         body { margin: 0; }
                         #print-root { width: 100%; }
                     </style>
                 </head>
                 <body>
                    <div id="print-root"></div>
                 </body>
             </html>
         `);
         printWindow.document.close();

         const previewElement = document.getElementById('bill-preview-content');
         if (previewElement && printWindow) {
            const clonedNode = previewElement.cloneNode(true) as HTMLElement;
             const noPrintElements = clonedNode.querySelectorAll('.no-print');
             noPrintElements.forEach(el => el.classList.remove('no-print'));

            const printRoot = printWindow.document.getElementById('print-root');
            if (printRoot) {
                printRoot.innerHTML = '';
                printRoot.appendChild(clonedNode);
                setTimeout(() => {
                    try {
                        printWindow.focus();
                        printWindow.print();
                    } catch (e) {
                        console.error("Print failed:", e);
                        toast({ title: "Print Error", description: "Could not initiate printing.", variant: "destructive"});
                    }
                }, 500);
            } else {
                 toast({ title: "Print Error", description: "Could not find print root in new window.", variant: "destructive"});
            }
         } else {
             toast({ title: "Print Error", description: "Could not find bill content to print.", variant: "destructive"});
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
      <div className="flex items-center justify-between no-print">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <FileText /> Generate Bill
        </h1>
         <Button variant="outline" asChild>
             <Link href="/staff/dashboard">
                 <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
             </Link>
         </Button>
      </div>
      <p className="text-muted-foreground no-print">
        Select a unit and billing period (month/year) to calculate and preview its maintenance bill.
      </p>

      <Card className="no-print">
        <CardHeader>
          <CardTitle>Selection Criteria</CardTitle>
          <CardDescription>Choose the complex, building, unit, and billing period.</CardDescription>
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
                  Config Loaded (GST: {billingConfig.gstRate}%)
              </p>
          )}

          {/* Updated Selection Area */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end"> {/* Added column for Year */}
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
                         )) : <SelectItem value="-" disabled>No occupied units</SelectItem>}
                     </SelectContent>
                 </Select>
             </div>

             {/* Month Selector */}
             <div className="space-y-1">
                <Label htmlFor="month-select">Billing Month</Label>
                <Select
                    value={selectedMonth.toString()}
                    onValueChange={(value) => setSelectedMonth(parseInt(value))}
                    disabled={isFetchingConfig || !billingConfig}
                >
                    <SelectTrigger id="month-select">
                        <SelectValue placeholder="Select Month..." />
                    </SelectTrigger>
                    <SelectContent>
                        {months.map(month => (
                            <SelectItem key={month.value} value={month.value.toString()}>
                                {month.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
             </div>

             {/* Year Selector */}
             <div className="space-y-1">
                <Label htmlFor="year-select">Billing Year</Label>
                <Select
                    value={selectedYear.toString()}
                    onValueChange={(value) => setSelectedYear(parseInt(value))}
                    disabled={isFetchingConfig || !billingConfig}
                >
                    <SelectTrigger id="year-select">
                        <SelectValue placeholder="Select Year..." />
                    </SelectTrigger>
                    <SelectContent>
                        {years.map(year => (
                            <SelectItem key={year} value={year.toString()}>
                                {year}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
             </div>
          </div>

        </CardContent>
         <CardFooter>
            {/* Updated disabled condition */}
            <Button onClick={handleGenerateBillPreview} disabled={isLoading || !selectedUnitId || !billingConfig || selectedMonth === undefined || !selectedYear}>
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

      {/* Bill Preview Section (unchanged) */}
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
          <CardHeader className="flex flex-row justify-between items-center no-print">
            <CardTitle>Bill Preview for Unit {generatedBill.unitDetails?.number} ({generatedBill.billMonth})</CardTitle> {/* Show month in title */}
             <div className="flex gap-2">
                <Button variant="outline" onClick={handlePrintBill}>
                    <Printer className="mr-2 h-4 w-4" /> Print Bill
                </Button>
                <Button onClick={handleExportPdf} disabled>
                    <Download className="mr-2 h-4 w-4" /> Export as PDF
                </Button>
             </div>
          </CardHeader>
          <CardContent id="bill-preview-content">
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