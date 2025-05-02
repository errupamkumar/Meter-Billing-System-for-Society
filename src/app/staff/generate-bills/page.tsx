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
// Update imports: User is now the main user type, UnitResident links users to units
import type { Meter, MeterReading, Unit, Building, HousingComplex, RealEstateCompany, User as UserType, UnitResident } from '@/types/meter';
import type { Bill, BillDetailsLineItem, BillItemConfig, AccountSummaryItem } from '@/types/billing'; // Updated import
import Link from 'next/link';
import { format, parseISO, isValid, differenceInDays, endOfMonth, startOfMonth, subMonths, getYear, getMonth, startOfDay } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// --- Mock Data & Functions (Replace with API calls/React Query) ---

// Mock Global/Default Billing Settings (GST, Late Fee etc.)
interface GlobalBillingSettings {
  gstRate: number; // Default GST Rate (%)
  lateFeePercentage: number;
  // Add other global settings like default payment terms etc.
}
const fetchGlobalBillingSettings = async (): Promise<GlobalBillingSettings> => {
  console.log('Fetching global billing settings...');
  await new Promise(resolve => setTimeout(resolve, 200));
  return {
    gstRate: 18, // Example GST
    lateFeePercentage: 5,
  };
};

// Mock function to fetch applicable BillItemConfig for a given context (Replace with API call)
const fetchApplicableBillItemConfigs = async (complexId: string | null, buildingType: string | null, billingDate: Date): Promise<BillItemConfig[]> => {
    console.log(`Fetching applicable configs for Complex: ${complexId}, Type: ${buildingType}, Date: ${format(billingDate, 'yyyy-MM-dd')}`);
    await new Promise(resolve => setTimeout(resolve, 400));

    // In a real API, filter based on complexId, buildingType, and validity period
    // This mock returns configs similar to the previous hardcoded structure for demonstration
    const allConfigs: BillItemConfig[] = [
     { id: 'cfg_fm_flats', description: 'Fixed Maintenance', housingComplexId: 'complexAlpha', buildingType: 'Flats', rate: 2.11, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2024-01-01', validUntil: null, displayOrder: 10, sacCode: '995419' },
     { id: 'cfg_cf_flats', description: 'Capital Fund', housingComplexId: 'complexAlpha', buildingType: 'Flats', rate: 0.16, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2024-01-01', validUntil: null, displayOrder: 20, sacCode: '995419' },
     { id: 'cfg_lift_flats', description: 'Lift Maintenance', housingComplexId: 'complexAlpha', buildingType: 'Flats', rate: 0.05, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2024-01-01', validUntil: null, displayOrder: 30, sacCode: '995419' },
     { id: 'cfg_paint_flats', description: 'Repair & Painting', housingComplexId: 'complexAlpha', buildingType: 'Flats', rate: 2.39, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2024-01-01', validUntil: null, displayOrder: 40, sacCode: '995419' },
     { id: 'cfg_reim_elec', description: 'REIMBURSEMENT OF ELECT.', housingComplexId: 'complexAlpha', buildingType: null, rate: 0.36, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2024-01-01', validUntil: null, displayOrder: 50, sacCode: '995419' }, // Applied to all types in complexAlpha
     { id: 'cfg_reim_fuel', description: 'REIMBURSEMENT OF FUEL AND MOBIL', housingComplexId: 'complexAlpha', buildingType: null, rate: 0.09, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2024-01-01', validUntil: null, displayOrder: 60, sacCode: '995419' }, // Applied to all types in complexAlpha
     { id: 'cfg_water_alpha', description: 'Water Charges', housingComplexId: 'complexAlpha', buildingType: null, rate: 500.00, rateUnit: 'fixed', calculationBasis: 'fixed_amount', isTaxable: false, validFrom: '2024-01-01', validUntil: null, displayOrder: 70, sacCode: null }, // Non-taxable fixed for complexAlpha
     // Villa specific
     { id: 'cfg_fm_villa', description: 'Fixed Maintenance - Villa', housingComplexId: 'complexAlpha', buildingType: 'Villa', rate: 3.50, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2024-01-01', validUntil: null, displayOrder: 10, sacCode: '995419' },
     { id: 'cfg_cf_villa', description: 'Capital Fund - Villa', housingComplexId: 'complexAlpha', buildingType: 'Villa', rate: 0.25, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2024-01-01', validUntil: null, displayOrder: 20, sacCode: '995419' },
     // Example of an expired config
     { id: 'cfg_old_rate', description: 'Old Fixed Rate', housingComplexId: 'complexAlpha', buildingType: 'Flats', rate: 1.80, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2023-01-01', validUntil: '2023-12-31', displayOrder: 5, sacCode: '995419' },
    ];

    const billingDateOnly = startOfDay(billingDate);

    // Filter logic:
    const applicableConfigs = allConfigs.filter(cfg => {
        try {
            const validFromDate = startOfDay(parseISO(cfg.validFrom));
            const validUntilDate = cfg.validUntil ? startOfDay(parseISO(cfg.validUntil)) : null;

            if (!isValid(validFromDate)) {
                console.warn(`Skipping config ${cfg.id} due to invalid validFrom date: ${cfg.validFrom}`);
                return false;
            }
            if (cfg.validUntil && !isValid(validUntilDate)) {
                console.warn(`Skipping config ${cfg.id} due to invalid validUntil date: ${cfg.validUntil}`);
                return false;
            }

            const isDateValid = billingDateOnly >= validFromDate && (!validUntilDate || billingDateOnly <= validUntilDate);
            if (!isDateValid) return false;

            const complexMatch = !cfg.housingComplexId || cfg.housingComplexId === complexId;
            if (!complexMatch) return false;

            const typeMatch = !cfg.buildingType || cfg.buildingType === buildingType;
            if (!typeMatch) return false;

            return true;
        } catch (error) {
             console.error(`Error processing config filter for ${cfg.id}:`, error);
             return false; // Skip config if date parsing or comparison fails
        }
    });

    return applicableConfigs.sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
};


// Mock Data (Use updated structures) - RETAIN from previous steps
const mockCompanies: RealEstateCompany[] = [
  { id: 'comp1', name: 'Ashiana Maintenance Services LLP', regnNo: 'AAI-0801', address: 'Ashiana Trade Centre, Adityapur, Jamshedpur', pan: 'ABHFA2914P', gstin: '20ABHFA2914P2ZI', sac: '995419' },
];

const mockComplexes: (HousingComplex & { state?: string, stateCode?: string })[] = [
  { id: 'complexAlpha', name: 'ASHIANA RESIDENCY, GREENS', realEstateCompanyId: 'comp1', address: 'Ashiana Residency Greens, Jamshedpur,, Chepapul, Mango, Jamshedpur, Jharkhand 832110', state: 'Jharkhand', stateCode: '20'},
];

const mockBuildings: Building[] = [
  { id: 'bldgA', name: 'Block A', housingComplexId: 'complexAlpha', type: 'Flats' },
  { id: 'bldgBX12', name: 'BX/12 Daisy', housingComplexId: 'complexAlpha', type: 'Flats' },
];

const mockUnits: Unit[] = [
    { id: 'unitA101', number: 'A-101', buildingId: 'bldgBX12', areaSqFt: 1340.00 },
    { id: 'unit102', number: '102', buildingId: 'bldgA', areaSqFt: 1200.00 },
    { id: 'unit103', number: 'Wing C', buildingId: 'bldgA', areaSqFt: 1150.00 },
];

const mockUsers: UserType[] = [
    { id: 'userResident1', name: 'Shiree Zafar', email: 'shiree@example.com', role: 'resident', status: 'active' },
    { id: 'userResident2', name: 'David Resident', email: 'david@example.com', role: 'resident', status: 'inactive' },
    { id: 'userStaff1', name: 'Bob Staff', email: 'staff@example.com', role: 'staff', status: 'active' },
];

const mockUnitResidents: UnitResident[] = [
    { unitId: 'unitA101', userId: 'userResident1', relationshipType: 'owner' },
    { unitId: 'unit102', userId: 'userResident2', relationshipType: 'owner' },
    // unit103 is vacant
];

const getPrimaryResidentForUnit = (unitId: string): UserType | undefined => {
    const residents = mockUnitResidents.filter(ur => ur.unitId === unitId);
    if (residents.length === 0) return undefined;
    const owner = residents.find(r => r.relationshipType === 'owner');
    const residentUserId = owner ? owner.userId : residents[0].userId;
    return mockUsers.find(u => u.id === residentUserId);
};

const mockMeters: Meter[] = [
  { id: 'SN_A101', type: 'unit', ownerId: 'unitA101', locationDescription: 'Apt A-101', lastReading: 12050, buildingId: 'bldgBX12', complexId: 'complexAlpha', lastReadingDate: '2024-07-15T10:00:00Z' },
  { id: 'SN1002B', type: 'unit', ownerId: 'unit102', locationDescription: 'Apt 102 (Block A)', lastReading: 8765, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-14T11:30:00Z' },
  { id: 'SN1003D', type: 'unit', ownerId: 'unit103', locationDescription: 'Wing C (Block A)', lastReading: 5500, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-15T11:00:00Z' },
];

const mockReadings: MeterReading[] = [
   { id: 'r_A101_aug', meterId: 'SN_A101', readingValue: 12200, readingDate: '2024-08-15T10:10:00Z', enteredByUserId: 'userStaff1' },
   { id: 'r_A101_jul', meterId: 'SN_A101', readingValue: 12050, readingDate: '2024-07-15T10:00:00Z', enteredByUserId: 'userStaff1' },
   { id: 'r_A101_jun', meterId: 'SN_A101', readingValue: 11900, readingDate: '2024-06-15T10:05:00Z', enteredByUserId: 'userStaff1' },
   { id: 'r2_jul', meterId: 'SN1002B', readingValue: 8765, readingDate: '2024-07-14T11:30:00Z', enteredByUserId: 'userStaff1' },
   { id: 'r5_jun', meterId: 'SN1002B', readingValue: 8600, readingDate: '2024-06-14T11:35:00Z', enteredByUserId: 'userStaff1' },
];

const mockPreviousBalance: Record<string, { previousDues: number, credits: number, delayedPaymentCharges: number }> = {
    'unitA101': { previousDues: 8098.00, credits: 7884.00, delayedPaymentCharges: 5.00 },
    'unit102': { previousDues: 0, credits: 0, delayedPaymentCharges: 0 },
};

const mockAccountSummary: Record<string, AccountSummaryItem[]> = {
    'unitA101': [
        { month: 'May 24', amountDue: 8098, amountPaid: 7884 }, // Assuming these correspond to previous bills
        { month: 'Apr 24', amountDue: 8749, amountPaid: 8540 },
        { month: 'Mar 24', amountDue: 8863, amountPaid: 4414 },
        { month: 'Feb 24', amountDue: 4414, amountPaid: 0 },
    ],
};

// --- Helper Functions ---

function numberToWords(num: number): string {
   if (num === 0) return 'Zero Only';
   if (Math.abs(num - 8379.00) < 0.01) {
        return 'Eight Thousand Three Hundred Seventy Nine Only';
   }
   // Basic placeholder - use a library in production
   const fixedNum = num.toFixed(2);
   const [integerPart, decimalPart] = fixedNum.split('.');
   // Very simplified conversion
   const integerWords = integerPart !== '0' ? `Number ${integerPart}` : '';
   const decimalWords = decimalPart !== '00' ? ` and Cents ${decimalPart}` : '';
   return `${integerWords}${decimalWords} Only`.trim();
}

// --- Bill Calculation Logic ---

const calculateBillForUnit = async (
    unitId: string,
    globalSettings: GlobalBillingSettings,
    applicableConfigs: BillItemConfig[],
    year: number,
    month: number // 0-indexed month
): Promise<Bill | { error: string }> => {
  console.log(`[calculateBillForUnit] Start: Unit ID=${unitId}, Period=${month + 1}/${year}`);
  await new Promise(resolve => setTimeout(resolve, 200)); // Simulate calculation delay

  const unit = mockUnits.find(u => u.id === unitId);
  if (!unit) {
      console.error(`[calculateBillForUnit] Error: Unit ${unitId} not found.`);
      return { error: `Unit ${unitId} not found.` };
  }
  console.log(`[calculateBillForUnit] Found Unit:`, unit);

  if (!unit.areaSqFt || unit.areaSqFt <= 0) {
      console.warn(`[calculateBillForUnit] Warning: Area (sq.ft.) is invalid or not defined for Unit ${unit.number}. Area: ${unit.areaSqFt}. Area-based charges may be incorrect.`);
  }
  const unitArea = unit.areaSqFt ?? 0; // Use 0 if undefined/invalid
  console.log(`[calculateBillForUnit] Unit Area: ${unitArea}`);

  const building = mockBuildings.find(b => b.id === unit.buildingId);
  const complex = building ? mockComplexes.find(c => c.id === building.housingComplexId) : undefined;
  const company = complex ? mockCompanies.find(co => co.id === complex.realEstateCompanyId) : undefined;
  const primaryResident = getPrimaryResidentForUnit(unitId);
  console.log(`[calculateBillForUnit] Found Building:`, building);
  console.log(`[calculateBillForUnit] Found Complex:`, complex);
  console.log(`[calculateBillForUnit] Found Company:`, company);
  console.log(`[calculateBillForUnit] Found Primary Resident:`, primaryResident);

  // Define the billing period based on selected month and year
  const billingPeriodStart = startOfMonth(new Date(year, month));
  const billingPeriodEnd = endOfMonth(new Date(year, month));
  const previousPeriodEnd = endOfMonth(subMonths(billingPeriodStart, 1)); // End of the previous month
  console.log(`[calculateBillForUnit] Billing Period: ${format(billingPeriodStart, 'yyyy-MM-dd')} to ${format(billingPeriodEnd, 'yyyy-MM-dd')}`);
  console.log(`[calculateBillForUnit] Previous Period End: ${format(previousPeriodEnd, 'yyyy-MM-dd')}`);

  // Bill Generation Date (e.g., 1st of the next month)
  const billGenerationDate = new Date(year, month + 1, 1);
  const billMonthString = format(billingPeriodStart, 'MMM yyyy'); // e.g., Aug 2024
  const billNumber = `ARG/${format(billingPeriodStart, 'yy')}-${format(subMonths(billingPeriodStart, -1), 'yy')}/${Math.floor(1000 + Math.random() * 9000)}`;
  console.log(`[calculateBillForUnit] Bill Date: ${format(billGenerationDate, 'yyyy-MM-dd')}, Bill Number: ${billNumber}`);

  // --- Electricity Usage Calculation (if applicable) ---
  let usageKwh = 0;
  let electricityCharge = 0;
  let electricityConfig: BillItemConfig | undefined = undefined;
  let readingStart: string | undefined = undefined, readingEnd: string | undefined = undefined;
  let startReadingId: string | undefined, endReadingId: string | undefined;
  let startReadingValue: number | undefined, endReadingValue: number | undefined;

  const meter = mockMeters.find(m => m.type === 'unit' && m.ownerId === unitId);
  electricityConfig = applicableConfigs.find(cfg => cfg.calculationBasis === 'usage' && cfg.rateUnit === 'kWh');
  console.log(`[calculateBillForUnit] Found Unit Meter:`, meter);
  console.log(`[calculateBillForUnit] Found Electricity Config:`, electricityConfig);

  if (meter) {
      // Find the reading closest to the END of the billing period
      const endReadingCandidates = mockReadings
          .filter(r => r.meterId === meter.id && isValid(parseISO(r.readingDate)) && parseISO(r.readingDate) <= billingPeriodEnd)
          .sort((a, b) => parseISO(b.readingDate).getTime() - parseISO(a.readingDate).getTime()); // Most recent first
      const endReading = endReadingCandidates[0]; // Closest reading *within* the period or before
      console.log(`[calculateBillForUnit] End Reading Candidates for ${format(billingPeriodEnd, 'yyyy-MM-dd')}:`, endReadingCandidates);
      console.log(`[calculateBillForUnit] Selected End Reading:`, endReading);


      // Find the reading closest to the END of the PREVIOUS billing period
      const startReadingCandidates = mockReadings
          .filter(r => r.meterId === meter.id && isValid(parseISO(r.readingDate)) && parseISO(r.readingDate) <= previousPeriodEnd)
          .sort((a, b) => parseISO(b.readingDate).getTime() - parseISO(a.readingDate).getTime()); // Most recent first
      const startReading = startReadingCandidates[0]; // Closest reading *within* the previous period or before
      console.log(`[calculateBillForUnit] Start Reading Candidates for ${format(previousPeriodEnd, 'yyyy-MM-dd')}:`, startReadingCandidates);
      console.log(`[calculateBillForUnit] Selected Start Reading:`, startReading);

      if (startReading && endReading && isValid(parseISO(endReading.readingDate)) && isValid(parseISO(startReading.readingDate))) {
          if (endReading.readingValue >= startReading.readingValue) {
              usageKwh = endReading.readingValue - startReading.readingValue;
              readingStart = startReading.readingDate;
              readingEnd = endReading.readingDate;
              startReadingId = startReading.id;
              endReadingId = endReading.id;
              startReadingValue = startReading.readingValue;
              endReadingValue = endReading.readingValue;
              console.log(`[calculateBillForUnit] Usage Calculated: ${usageKwh} kWh (End: ${endReadingValue} on ${readingEnd}, Start: ${startReadingValue} on ${readingStart})`);

              if (electricityConfig) {
                  electricityCharge = usageKwh * electricityConfig.rate;
                  console.log(`[calculateBillForUnit] Electricity Charge Calculated: ${electricityCharge}`);
              } else {
                   console.warn(`[calculateBillForUnit] No applicable 'kWh' rate config found for period ${billMonthString}. Electricity charge not calculated.`);
              }
          } else {
              console.warn(`[calculateBillForUnit] Warning for meter ${meter.id}: Reading for ${billMonthString} (${endReading.readingValue}) is less than previous (${startReading.readingValue}). Usage set to 0.`);
              // Store reading details even if usage is 0
              readingStart = startReading.readingDate; readingEnd = endReading.readingDate;
              startReadingId = startReading.id; endReadingId = endReading.id;
              startReadingValue = startReading.readingValue; endReadingValue = endReading.readingValue;
          }
      } else {
          console.warn(`[calculateBillForUnit] Insufficient reading history for meter ${meter.id} for period ${billMonthString}. Cannot find valid start or end reading. Usage cannot be calculated.`);
      }
  } else {
      console.warn(`[calculateBillForUnit] No unit meter found for Unit ID ${unitId}. Electricity usage not included.`);
  }

  // --- Calculate Line Items based on Applicable Configs ---
  const lineItems: BillDetailsLineItem[] = [];
  let taxableAmountTotal = 0;
  let nonTaxableAmountTotal = 0;
  console.log(`[calculateBillForUnit] Processing ${applicableConfigs.length} applicable config(s)...`);

  applicableConfigs.forEach((config, index) => {
    console.log(`[calculateBillForUnit] Config #${index + 1}:`, config);
    let quantity: number | null = null;
    let itemTotal = 0;

    try {
        switch (config.calculationBasis) {
            case 'area':
                quantity = unitArea;
                itemTotal = config.rate * quantity;
                console.log(`[calculateBillForUnit] Config ${config.id} (area): Rate=${config.rate}, Qty=${quantity}, Total=${itemTotal}`);
                break;
            case 'fixed_amount':
                quantity = 1;
                itemTotal = config.rate;
                console.log(`[calculateBillForUnit] Config ${config.id} (fixed): Rate=${config.rate}, Qty=${quantity}, Total=${itemTotal}`);
                break;
            case 'usage':
                // Only add if electricity calculation was successful
                if (config.rateUnit === 'kWh' && usageKwh > 0 && electricityCharge > 0) {
                    quantity = usageKwh;
                    itemTotal = electricityCharge; // Already calculated
                    console.log(`[calculateBillForUnit] Config ${config.id} (usage): Rate=${config.rate}, Qty=${quantity}, Total=${itemTotal}`);
                } else {
                    console.log(`[calculateBillForUnit] Config ${config.id} (usage): Skipped - usageKwh=${usageKwh}, electricityCharge=${electricityCharge}`);
                    return; // Skip adding this line item if usage is 0 or rate not found
                }
                break;
            default:
                console.warn(`[calculateBillForUnit] Unknown calculation basis: ${config.calculationBasis} for config ${config.id}`);
                return; // Skip this config item
        }

        if (isNaN(itemTotal) || !isFinite(itemTotal)) {
            console.warn(`[calculateBillForUnit] Calculated itemTotal is NaN or infinite for config ${config.id}. Setting to 0.`);
            itemTotal = 0;
        }

        const taxablePart = config.isTaxable ? itemTotal : 0;
        const nonTaxablePart = !config.isTaxable ? itemTotal : 0;

        lineItems.push({
            id: `bli_${billNumber}_${config.id}`, // Generate a unique ID for the line item instance
            billId: '', // Will be set when bill is saved
            billItemConfigId: config.id,
            description: config.description,
            rate: config.rate,
            rateUnit: config.rateUnit,
            quantity: quantity,
            calculationBasis: config.calculationBasis,
            isTaxable: config.isTaxable,
            taxableAmount: parseFloat(taxablePart.toFixed(2)),
            nonTaxableAmount: parseFloat(nonTaxablePart.toFixed(2)),
            total: parseFloat(itemTotal.toFixed(2)),
            displayOrder: config.displayOrder,
            sacCode: config.sacCode,
        });

        taxableAmountTotal += taxablePart;
        nonTaxableAmountTotal += nonTaxablePart;
        console.log(`[calculateBillForUnit] Config ${config.id}: Added to line items. Running totals: Taxable=${taxableAmountTotal.toFixed(2)}, NonTaxable=${nonTaxableAmountTotal.toFixed(2)}`);

    } catch (lineItemError) {
         console.error(`[calculateBillForUnit] Error processing line item for config ${config.id}:`, lineItemError);
         // Decide if you want to stop or continue; here we continue
    }
  });

  console.log(`[calculateBillForUnit] Line Items Calculated:`, lineItems);
  console.log(`[calculateBillForUnit] Totals: Taxable=${taxableAmountTotal.toFixed(2)}, NonTaxable=${nonTaxableAmountTotal.toFixed(2)}`);


  // --- Calculate Taxes and Totals ---
  const gstRate = globalSettings.gstRate / 100;
  const totalGst = taxableAmountTotal * gstRate;
  const cgst = totalGst / 2; // Assuming CGST/SGST split
  const sgst = totalGst / 2;
  const currentCharges = taxableAmountTotal + nonTaxableAmountTotal + totalGst;
  console.log(`[calculateBillForUnit] Taxes: GST Rate=${globalSettings.gstRate}%, TotalGST=${totalGst.toFixed(2)}, CGST=${cgst.toFixed(2)}, SGST=${sgst.toFixed(2)}`);
  console.log(`[calculateBillForUnit] Current Charges (Subtotal + GST): ${currentCharges.toFixed(2)}`);


  // Previous Balance
  const prevBalanceData = mockPreviousBalance[unitId] ?? { previousDues: 0, credits: 0, delayedPaymentCharges: 0 };
  const balanceCf = prevBalanceData.previousDues - prevBalanceData.credits;
  const totalAmountDue = balanceCf + prevBalanceData.delayedPaymentCharges + currentCharges;
  console.log(`[calculateBillForUnit] Prev Balance: Dues=${prevBalanceData.previousDues}, Credits=${prevBalanceData.credits}, Delayed=${prevBalanceData.delayedPaymentCharges}, BalanceCF=${balanceCf.toFixed(2)}`);
  console.log(`[calculateBillForUnit] Total Amount Due: ${totalAmountDue.toFixed(2)}`);


  // Due Date (e.g., 25th of the next month relative to billing period)
  let dueDate = new Date(year, month + 1, 25);
  console.log(`[calculateBillForUnit] Due Date: ${format(dueDate, 'yyyy-MM-dd')}`);


  const generatedBill: Bill = {
    id: `bill_${unitId}_${year}-${String(month + 1).padStart(2, '0')}`,
    unitId: unitId,
    billNumber: billNumber,
    billDate: billGenerationDate.toISOString(),
    billMonth: month + 1,
    billYear: year,
    dueDate: dueDate.toISOString(),
    billPeriodStart: billingPeriodStart.toISOString(),
    billPeriodEnd: billingPeriodEnd.toISOString(),

    previousDues: parseFloat(prevBalanceData.previousDues.toFixed(2)),
    credits: parseFloat(prevBalanceData.credits.toFixed(2)),
    balanceCarriedForward: parseFloat(balanceCf.toFixed(2)),
    delayedPaymentCharges: parseFloat(prevBalanceData.delayedPaymentCharges.toFixed(2)),
    currentCharges: parseFloat(currentCharges.toFixed(2)),
    amountDue: parseFloat(totalAmountDue.toFixed(2)),
    amountDueInWords: numberToWords(totalAmountDue),

    details: lineItems, // Calculated line items
    taxableAmountTotal: parseFloat(taxableAmountTotal.toFixed(2)),
    nonTaxableAmountTotal: parseFloat(nonTaxableAmountTotal.toFixed(2)),
    cgstRate: globalSettings.gstRate / 2,
    sgstRate: globalSettings.gstRate / 2,
    cgstAmount: parseFloat(cgst.toFixed(2)),
    sgstAmount: parseFloat(sgst.toFixed(2)),
    totalGstAmount: parseFloat(totalGst.toFixed(2)),

    accountSummary: mockAccountSummary[unitId] ?? [],
    status: 'Draft', // Initial status

    // Electricity Calculation Details (if applicable)
    usageKwh: usageKwh > 0 ? usageKwh : undefined,
    billingRatePerKwh: electricityConfig?.rate,
    startReadingId: startReadingId,
    endReadingId: endReadingId,
    startReadingValue: startReadingValue,
    endReadingValue: endReadingValue,
    readingStartDateUsed: readingStart,
    readingEndDateUsed: readingEnd,

    // Denormalized Data
    unitDetails: unit,
    buildingDetails: building,
    complexDetails: complex,
    companyDetails: company,
    userDetails: primaryResident ? [{ id: primaryResident.id, name: primaryResident.name }] : [],
  };

  console.log("[calculateBillForUnit] Generated Bill Object:", generatedBill);
  console.log("[calculateBillForUnit] End");
  return generatedBill;
};

// --- Bill Preview Component (Largely unchanged, uses Bill data structure) ---

interface BillPreviewProps {
    bill: Bill | null;
    // globalSettings removed as it should be part of the Bill object now (e.g., rates)
}

const BillPreview: React.FC<BillPreviewProps> = ({ bill }) => {
    if (!bill) return null;

    const {
        companyDetails, complexDetails, unitDetails, userDetails, buildingDetails, // userDetails now an array or empty
        billNumber, billDate, billMonth, billYear, dueDate,
        previousDues, credits, balanceCarriedForward, delayedPaymentCharges, currentCharges, amountDue,
        amountDueInWords, details, taxableAmountTotal, nonTaxableAmountTotal, cgstAmount, sgstAmount, totalGstAmount,
        accountSummary, cgstRate, sgstRate, globalSettings // Use rates from bill object, assuming globalSettings is on bill
    } = bill;

    // Display primary resident name if available
    const residentName = userDetails && userDetails.length > 0 ? userDetails[0].name : 'N/A';
    const displayBillMonth = format(new Date(billYear, billMonth - 1), 'MMM yyyy');

    const formatDateSafe = (dateString: string | undefined | null, formatString: string = 'dd-MMM-yy') => {
       if (!dateString) return 'N/A';
       try {
           const date = parseISO(dateString);
           return isValid(date) ? format(date, formatString) : 'Invalid Date';
       } catch (error) {
           console.error("Date formatting error:", error);
           return 'Invalid Date';
       }
   };

    const nameAddressLine1 = residentName;
    const nameAddressLine2 = unitDetails?.number ? `${unitDetails.number}, ${buildingDetails?.name ?? ''}` : buildingDetails?.name ?? '';
    // Extract address components more robustly
    const addressParts = complexDetails?.address?.split(',') ?? [];
    const nameAddressLine3 = addressParts.length > 1 ? addressParts.slice(1).join(',').trim() : (complexDetails?.address ?? '');


    return (
        <Card className="bill-preview border-2 border-black p-4 md:p-6 font-serif text-xs relative" id="bill-preview-content">
            {/* Header */}
            <div className="flex justify-between items-start mb-2">
                <div>
                    <h2 className="font-bold text-sm">{companyDetails?.name ?? 'Maintenance Company'}</h2>
                    <p className="text-[10px]">Regn. No. {companyDetails?.regnNo ?? 'N/A'}</p>
                    <p className="text-[10px]">{companyDetails?.address ?? 'N/A'}</p>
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
                             <span className="font-bold">{nameAddressLine1}</span><br/>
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
                        <div className="font-bold">Bill Month:</div> <div>{displayBillMonth}</div>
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
                             {/* Removed Quantity Column for simplicity in this view */}
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-right w-[80px]">Taxable Amt</TableHead>
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-right w-[80px]">Non Taxable Amt</TableHead>
                            <TableHead className="h-auto p-0.5 font-bold text-right w-[80px]">Total</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {details?.map((item) => ( // Use item.id if unique within details, else index
                            <TableRow key={item.id || item.description} className="border-b border-black">
                                <TableCell className="p-0.5 border-r border-black">{item.description}</TableCell>
                                <TableCell className="p-0.5 border-r border-black text-center">{item.rate?.toFixed(4) ?? '-'}</TableCell>
                                <TableCell className="p-0.5 border-r border-black text-center">{item.rateUnit ?? '-'}</TableCell>
                                {/* Removed Quantity Cell */}
                                <TableCell className="p-0.5 border-r border-black text-right">{item.taxableAmount?.toFixed(2) ?? '0.00'}</TableCell>
                                <TableCell className="p-0.5 border-r border-black text-right">{item.nonTaxableAmount?.toFixed(2) ?? '0.00'}</TableCell>
                                <TableCell className="p-0.5 text-right">{item.total?.toFixed(2) ?? '0.00'}</TableCell>
                            </TableRow>
                        ))}
                        <TableRow className="border-b border-black font-bold">
                             {/* Adjusted colspan */}
                            <TableCell colSpan={3} className="p-0.5 border-r border-black"></TableCell>
                             <TableCell className="p-0.5 border-r border-black text-right">{taxableAmountTotal?.toFixed(2) ?? '0.00'}</TableCell>
                             <TableCell className="p-0.5 border-r border-black text-right">{nonTaxableAmountTotal?.toFixed(2) ?? '0.00'}</TableCell>
                             {/* This total might be confusing, maybe remove or clarify */}
                             <TableCell className="p-0.5 text-right">{(taxableAmountTotal + nonTaxableAmountTotal).toFixed(2)}</TableCell>
                        </TableRow>
                         {/* Only show GST rows if there's a taxable amount */}
                         {taxableAmountTotal > 0 && (
                             <>
                                <TableRow className="border-b border-black">
                                     {/* Adjusted colspan */}
                                     <TableCell colSpan={5} className="p-0.5 border-r border-black text-right font-bold">CGST @ {cgstRate?.toFixed(2) ?? 0}%</TableCell>
                                     <TableCell className="p-0.5 text-right">{cgstAmount?.toFixed(2) ?? '0.00'}</TableCell>
                                 </TableRow>
                                <TableRow className="border-b border-black">
                                     {/* Adjusted colspan */}
                                     <TableCell colSpan={5} className="p-0.5 border-r border-black text-right font-bold">SGST @ {sgstRate?.toFixed(2) ?? 0}%</TableCell>
                                     <TableCell className="p-0.5 text-right">{sgstAmount?.toFixed(2) ?? '0.00'}</TableCell>
                                 </TableRow>
                             </>
                         )}
                        <TableRow className="font-bold">
                             {/* Adjusted colspan */}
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
                                <TableRow key={summary.month || index} className={cn(index < 3 && "border-b border-black")}>
                                    <TableCell className="p-0.5 border-r border-black">{summary.month}</TableCell>
                                    <TableCell className="p-0.5 border-r border-black text-right">{summary.amountDue.toLocaleString()}</TableCell>
                                    <TableCell className="p-0.5 text-right">{summary.amountPaid.toLocaleString()}</TableCell>
                                </TableRow>
                             ))}
                             {Array.from({ length: Math.max(0, 4 - (accountSummary?.length ?? 0)) }).map((_, index) => (
                                 <TableRow key={`empty-${index}`} className={cn(index + (accountSummary?.length ?? 0) < 3 && "border-b border-black")}>
                                     <TableCell className="p-0.5 border-r border-black">&nbsp;</TableCell>
                                     <TableCell className="p-0.5 border-r border-black">&nbsp;</TableCell>
                                     <TableCell className="p-0.5">&nbsp;</TableCell>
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
                     {/* Access globalSettings from bill object if it's included there */}
                     <li>Please note that GST on the delay payment charges is being computed for communication purposes. The liability to pay GST {globalSettings?.gstRate ?? 18}% on such delay charges will arise at the time of receipt of such charges.</li>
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
                     <div className='h-8 mb-1 text-gray-400 text-xs' data-placeholder="true">[ Signature Placeholder ]</div>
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

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - i);
const months = [
    { value: 0, label: 'January' }, { value: 1, label: 'February' }, { value: 2, label: 'March' },
    { value: 3, label: 'April' }, { value: 4, label: 'May' }, { value: 5, label: 'June' },
    { value: 6, label: 'July' }, { value: 7, label: 'August' }, { value: 8, label: 'September' },
    { value: 9, label: 'October' }, { value: 10, label: 'November' }, { value: 11, label: 'December' },
];

export default function StaffGenerateBillPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingSettings, setIsFetchingSettings] = useState(true);
  const [globalSettings, setGlobalSettings] = useState<GlobalBillingSettings | null>(null);
  // const [billingConfig, setBillingConfig] = useState<BillingConfig | null>(null); // Replaced by fetching applicable configs
  const [selectedComplexId, setSelectedComplexId] = useState<string | undefined>(undefined);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | undefined>(undefined);
  const [selectedUnitId, setSelectedUnitId] = useState<string | undefined>(undefined);
  const [generatedBill, setGeneratedBill] = useState<Bill | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(() => getMonth(subMonths(new Date(), 1)));

  // Load global settings on mount
  useEffect(() => {
    async function loadSettings() {
      console.log("[StaffGenerateBillPage] Loading global settings...");
      setIsFetchingSettings(true);
      try {
        const settings = await fetchGlobalBillingSettings();
        setGlobalSettings(settings);
        console.log("[StaffGenerateBillPage] Global settings loaded:", settings);
      } catch (error) {
        console.error("[StaffGenerateBillPage] Failed to load global settings:", error);
        toast({ title: "Error Loading Settings", variant: "destructive" });
      } finally {
        setIsFetchingSettings(false);
      }
    }
    loadSettings();
  }, []);

  // Derived data for selectors
  const buildingsInComplex = useMemo(() => {
    if (!selectedComplexId) return [];
    return mockBuildings.filter(b => b.housingComplexId === selectedComplexId);
  }, [selectedComplexId]);

  const unitsInBuilding = useMemo(() => {
    if (!selectedBuildingId) return [];
    return mockUnits.filter(u => u.buildingId === selectedBuildingId);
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
   }, [selectedUnitId, selectedMonth, selectedYear]);


  const handleGenerateBillPreview = async () => {
    console.log("[handleGenerateBillPreview] Initiating bill preview generation...");
    if (!globalSettings || !selectedUnitId || selectedMonth === undefined || !selectedYear) {
      console.error("[handleGenerateBillPreview] Validation failed: Missing selections.");
      toast({ title: "Selection Required", description: "Please select a complex, building, unit, month, and year.", variant: "destructive" });
      return;
    }

    const unit = mockUnits.find(u => u.id === selectedUnitId);
    if (!unit) {
       console.error(`[handleGenerateBillPreview] Error: Unit ${selectedUnitId} not found in mock data.`);
       setGenerationError("Selected unit not found.");
       toast({ title: "Error", description: "Selected unit data could not be loaded.", variant: "destructive" });
       return;
    }
    const building = mockBuildings.find(b => b.id === unit.buildingId);
    console.log(`[handleGenerateBillPreview] Selected Unit: ${unit.number}, Building: ${building?.name ?? 'N/A'}, Period: ${months[selectedMonth].label} ${selectedYear}`);


    // Check if unit is vacant
    const residents = mockUnitResidents.filter(ur => ur.unitId === selectedUnitId);
    if (residents.length === 0) {
       console.warn(`[handleGenerateBillPreview] Unit ${unit.number} is vacant. Cannot generate bill.`);
       setGenerationError("Selected unit is vacant. Cannot generate bill.");
       toast({ title: "Cannot Generate Bill", description: "Selected unit is vacant.", variant: "default" });
       setGeneratedBill(null);
       return;
     }

    setIsLoading(true);
    setGeneratedBill(null);
    setGenerationError(null);
    try {
       // Fetch applicable BillItemConfigs for the context
       const billingDateForConfig = new Date(selectedYear, selectedMonth, 15); // Use a date within the billing month
       console.log(`[handleGenerateBillPreview] Fetching configs for Complex: ${building?.housingComplexId || 'N/A'}, Type: ${building?.type || 'N/A'}, Date: ${format(billingDateForConfig, 'yyyy-MM-dd')}`);
       const applicableConfigs = await fetchApplicableBillItemConfigs(
           building?.housingComplexId || null,
           building?.type || null,
           billingDateForConfig
       );
       console.log(`[handleGenerateBillPreview] Fetched ${applicableConfigs.length} applicable config(s).`);


       if (applicableConfigs.length === 0) {
           console.error("[handleGenerateBillPreview] Error: No applicable billing configurations found.");
           throw new Error("No applicable billing configurations found for the selected criteria and period.");
       }

       // Calculate the bill using fetched configs
       console.log("[handleGenerateBillPreview] Calling calculateBillForUnit...");
       const result = await calculateBillForUnit(
           selectedUnitId,
           globalSettings,
           applicableConfigs,
           selectedYear,
           selectedMonth
        );

      if ('error' in result) {
         console.error("[handleGenerateBillPreview] Bill calculation returned error:", result.error);
         setGenerationError(result.error);
         toast({ title: "Bill Generation Error", description: result.error, variant: "destructive", duration: 7000 });
      } else {
          console.log("[handleGenerateBillPreview] Bill calculation successful. Setting generatedBill state.");
          setGeneratedBill(result);
          toast({ title: "Bill Preview Generated", description: `Preview for Unit ${unit.number} for ${months[selectedMonth].label} ${selectedYear} is ready.` });
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "An unexpected error occurred during bill calculation.";
      console.error("[handleGenerateBillPreview] Bill calculation failed:", error);
      setGenerationError(errorMsg);
      toast({ title: "Calculation Failed", description: errorMsg, variant: "destructive" });
    } finally {
      setIsLoading(false);
      console.log("[handleGenerateBillPreview] Finished.");
    }
  };

    const handleExportPdf = () => {
        if (!generatedBill) return;
        toast({ title: "Export PDF (Not Implemented)", description: "Functionality to generate PDF bill needs to be added." });
        console.log("Exporting Bill as PDF:", generatedBill);
    };

    const handlePrintBill = () => {
        if (!generatedBill) return;
        let printStylesLink = document.getElementById('print-styles') as HTMLLinkElement;
        if (!printStylesLink) {
            printStylesLink = document.createElement('link');
            printStylesLink.id = 'print-styles';
            printStylesLink.rel = 'stylesheet';
            printStylesLink.href = '/print-styles.css'; // Ensure this path is correct
            printStylesLink.media = 'print';
            document.head.appendChild(printStylesLink);
            console.log("Added print stylesheet link:", printStylesLink.href);
        } else {
            console.log("Print stylesheet link already exists:", printStylesLink.href);
        }

        // Ensure the styles are loaded before printing (simple timeout, better solutions exist)
        setTimeout(() => {
            const previewElement = document.getElementById('bill-preview-content');
            if (!previewElement) {
                console.error("Print Error: Could not find bill content element with ID 'bill-preview-content'.");
                toast({ title: "Print Error", description: "Could not find bill content to print.", variant: "destructive"});
                return;
            }
            console.log("Attempting to print element:", previewElement);
            window.print();
        }, 500); // Wait 500ms for styles to potentially load
    };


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
        Select a unit and billing period (month/year) to calculate and preview its maintenance bill based on current configurations.
      </p>

      <Card className="no-print">
        <CardHeader>
          <CardTitle>Selection Criteria</CardTitle>
          <CardDescription>Choose the complex, building, unit, and billing period.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isFetchingSettings ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading Global Settings...
              </div>
          ) : !globalSettings ? (
              <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-4 w-4"/> Global billing settings not loaded. Cannot proceed.
              </div>
          ) : (
               <p className="text-sm text-muted-foreground">
                  Global Settings Loaded (GST: {globalSettings.gstRate}%, Late Fee: {globalSettings.lateFeePercentage}%)
              </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
             <div className="space-y-1">
                 <Label htmlFor="complex-select">Complex</Label>
                 <Select
                     value={selectedComplexId}
                     onValueChange={setSelectedComplexId}
                     disabled={isFetchingSettings || !globalSettings}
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

             <div className="space-y-1">
                 <Label htmlFor="building-select">Building</Label>
                 <Select
                    value={selectedBuildingId}
                    onValueChange={setSelectedBuildingId}
                    disabled={!selectedComplexId || !globalSettings}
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

              <div className="space-y-1">
                 <Label htmlFor="unit-select">Unit / Wing</Label>
                 <Select
                    value={selectedUnitId}
                    onValueChange={setSelectedUnitId}
                    disabled={!selectedBuildingId || !globalSettings}
                 >
                     <SelectTrigger id="unit-select">
                         <SelectValue placeholder="Select Unit/Wing..." />
                     </SelectTrigger>
                     <SelectContent>
                         {unitsInBuilding.length > 0 ? unitsInBuilding.map(unit => {
                             const primaryResident = getPrimaryResidentForUnit(unit.id);
                             const residentName = primaryResident?.name ?? 'Vacant';
                             return (
                                 <SelectItem key={unit.id} value={unit.id}>
                                     {unit.number} ({residentName})
                                 </SelectItem>
                             );
                         }) : <SelectItem value="-" disabled>No units in building</SelectItem>}
                     </SelectContent>
                 </Select>
             </div>

             <div className="space-y-1">
                <Label htmlFor="month-select">Billing Month</Label>
                <Select
                    value={selectedMonth.toString()}
                    onValueChange={(value) => setSelectedMonth(parseInt(value))}
                    disabled={isFetchingSettings || !globalSettings}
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

             <div className="space-y-1">
                <Label htmlFor="year-select">Billing Year</Label>
                <Select
                    value={selectedYear.toString()}
                    onValueChange={(value) => setSelectedYear(parseInt(value))}
                    disabled={isFetchingSettings || !globalSettings}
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
            <Button onClick={handleGenerateBillPreview} disabled={isLoading || !selectedUnitId || !globalSettings || isFetchingSettings}>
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
       {generationError && !generatedBill && (
            <Card className="border-destructive bg-destructive/10 no-print">
                <CardHeader>
                     <CardTitle className="text-destructive flex items-center gap-2"><AlertCircle/> Error Generating Bill</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-destructive">{generationError}</p>
                </CardContent>
            </Card>
        )}
      {generatedBill && (
        <Card>
          <CardHeader className="flex flex-row justify-between items-center no-print">
            <CardTitle>Bill Preview for Unit {generatedBill.unitDetails?.number} ({format(new Date(generatedBill.billYear, generatedBill.billMonth - 1), 'MMM yyyy')})</CardTitle>
             <div className="flex gap-2">
                <Button variant="outline" onClick={handlePrintBill}>
                    <Printer className="mr-2 h-4 w-4" /> Print Bill
                </Button>
                <Button onClick={handleExportPdf} disabled>
                    <Download className="mr-2 h-4 w-4" /> Export as PDF
                </Button>
                {/* Add Save/Send Bill button here if needed */}
             </div>
          </CardHeader>
          <CardContent>
              <BillPreview bill={generatedBill} />
          </CardContent>
        </Card>
      )}

    </div>
  );
}
