/**
 * @fileOverview Data type definitions related to billing.
 */
import type { Unit, Building, HousingComplex, RealEstateCompany, MeterReading, User } from './meter'; // Import related types


/**
 * Represents a line item in the detailed section of the bill.
 */
export interface BillDetailsLineItem {
  description: string;
  rate: number | null; // Rate per unit (e.g., per sq.ft.) - null if not applicable
  unit: string; // e.g., sq.ft.
  taxableAmount: number;
  nonTaxableAmount: number;
  total: number;
}

/**
 * Represents the summary of account activity for previous months.
 */
export interface AccountSummaryItem {
    month: string; // e.g., "Jan", "Dec"
    amountDue: number;
    amountPaid: number;
}


/**
 * Represents a generated Bill for a specific Unit, mimicking the detailed invoice format.
 */
export interface Bill {
  id: string; // Unique bill identifier
  unitId: string; // ID of the Unit being billed
  userId?: string; // ID of the resident User (if known/assigned)

  // Header Information
  billNumber: string; // e.g., ARG/24-25/1634
  billDate: string; // ISO date string (when the bill was generated)
  billMonth: string; // e.g., Feb 2025
  dueDate: string; // ISO date string

  // Period Information (derived from readings)
  billPeriodStart: string; // ISO date string (start of billing month)
  billPeriodEnd: string; // ISO date string (end of billing month)

  // Amount Summary Block
  previousDues: number;
  credits: number;
  balanceCarriedForward: number; // Calculated: previousDues - credits
  delayedPaymentCharges: number;
  currentCharges: number; // Calculated: taxableAmountTotal + totalGstAmount
  amountDue: number; // Calculated: balanceCarriedForward + delayedPaymentCharges + currentCharges
  amountDueInWords: string;

  // Details of Bill (Line Items)
  details: BillDetailsLineItem[];

  // Totals from Details
  taxableAmountTotal: number;
  nonTaxableAmountTotal: number;

  // Tax Breakdown
  cgstAmount: number; // Calculated based on taxableAmountTotal and GST rate
  sgstAmount: number; // Calculated based on taxableAmountTotal and GST rate
  totalGstAmount: number; // Calculated: cgstAmount + sgstAmount

  // Account Summary (Past Months)
  accountSummary: AccountSummaryItem[];

  // Status and Payment
  status: 'Paid' | 'Due' | 'Overdue' | 'Draft'; // Status of the bill
  paymentDate?: string; // ISO date string if paid

  // Fields for Calculation Traceability (Optional but helpful)
  startReadingId?: string; // ID of the MeterReading used as the start value
  endReadingId?: string; // ID of the MeterReading used as the end value
  startReadingValue?: number; // Meter value at the start of the period
  endReadingValue?: number; // Meter value at the end of the period
  usageKwh?: number; // kWh consumed during the period (informational)
  billingRatePerKwh?: number; // Electricity rate applied (informational)
  gstRate?: number; // GST rate used for calculation
  readingStartDateUsed?: string; // Actual date of the start reading used
  readingEndDateUsed?: string; // Actual date of the end reading used

  // Denormalized data for easy display in the preview
  unitDetails?: Unit; // Unit now includes areaSqFt implicitly via the updated Unit type definition
  buildingDetails?: Building;
  complexDetails?: HousingComplex & { state?: string, stateCode?: string };
  companyDetails?: RealEstateCompany & { logoUrl?: string, regnNo?: string, pan?: string, gstin?: string, sac?: string }; // Added more fields
  userDetails?: { id: string; name: string; }; // Simplified user details for display
}
