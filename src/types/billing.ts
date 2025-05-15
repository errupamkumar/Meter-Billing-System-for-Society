/**
 * @fileOverview Data type definitions related to billing.
 */
import type { Unit, Building, HousingComplex, RealEstateCompany, MeterReading, User as UserType } from './meter'; // Import related types

/**
 * Represents the configuration for a single billable item.
 * This defines HOW an item *should* be calculated (rate, basis, taxability).
 */
export interface BillItemConfig {
  id: string;
  description: string;
  housingComplexId?: string | null; // Optional: Specific complex
  buildingType?: string | null;     // Optional: Specific building type
  // other criteria...
  rate: number;                     // The rate itself
  rateUnit: string;                 // 'sq.ft.', 'fixed', 'kWh', etc.
  calculationBasis: 'area' | 'fixed_amount' | 'usage' | 'other'; // How to use the rate
  isTaxable: boolean;
  validFrom: string; // ISO Date string
  validUntil?: string | null; // ISO Date string
  displayOrder?: number;
  sacCode?: string | null;
}


/**
 * Represents a line item as it appears on a *specific, generated* bill.
 * This stores the *result* of applying a BillItemConfig at the time of generation.
 * Mirrors the BillDetailsLineItemDto from backend.
 */
export interface BillDetailsLineItem {
  id: string; // Unique within the bill details context
  billId: string; // Reference to the parent Bill
  billItemConfigId?: string | null; // Reference to the config used
  description: string;             // Description shown on the bill (copied/generated)
  rate?: string | null;              // Rate applied (copied) - string to match DTO
  rateUnit?: string | null;          // Rate unit (copied)
  quantity?: string | null;          // Quantity used in calculation (area, usage, 1) - string to match DTO
  calculationBasis: 'AREA' | 'FIXED_AMOUNT' | 'USAGE' | 'OTHER'; // Basis used (copied)
  isTaxable: boolean;              // Taxability applied (copied)
  taxableAmount: string | null;           // Calculated taxable amount for this line - string to match DTO
  nonTaxableAmount: string | null;        // Calculated non-taxable amount for this line - string to match DTO
  total: string | null;                   // Total for this line (taxable + non-taxable) - string to match DTO
  displayOrder?: number;
  sacCode?: string | null;         // SAC code applied (copied)
}

/**
 * Represents the summary of account activity for previous months (often shown on bill).
 */
export interface AccountSummaryItem {
    month: string; // e.g., "Jan 24"
    amountDue: number;
    amountPaid: number;
}

/**
 * Represents the global settings used during bill calculation.
 * Added here to be stored with the generated bill.
 */
interface GlobalBillingSettings {
  gstRate: number;
  lateFeePercentage: number;
  // ... any other global settings used in calculation
}

/**
 * Represents a generated Bill for a specific Unit.
 */
export interface Bill {
  id: string; // Unique bill identifier
  unitId: string; // ID of the Unit being billed
  billNumber: string; // Unique bill number
  billDate: string; // ISO date string (when generated)
  billMonth: number; // Month number (1-12)
  billYear: number; // Year (e.g., 2024)
  dueDate: string; // ISO date string
  billPeriodStart: string; // ISO date string
  billPeriodEnd: string; // ISO date string

  // Financial Summary
  previousDues: number;
  credits: number;
  balanceCarriedForward: number;
  delayedPaymentCharges: number;
  currentCharges: number; // Sum of details.total + totalGstAmount
  amountDue: number; // balanceCarriedForward + delayedPaymentCharges + currentCharges
  amountDueInWords?: string | null;

  // Details & Tax
  details: BillDetailsLineItem[]; // The calculated line items for THIS bill
  taxableAmountTotal: number;
  nonTaxableAmountTotal: number;
  cgstRate?: number | null;
  sgstRate?: number | null;
  igstRate?: number | null;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount?: number; // Added optional igstAmount
  totalGstAmount: number;
  globalSettings?: GlobalBillingSettings | null; // Store settings used

  // Status & Payment
  status: 'Draft' | 'Generated' | 'Sent' | 'Paid' | 'PartiallyPaid' | 'Overdue' | 'Cancelled';
  paymentDate?: string | null; // ISO date string

  // Account History (Optional - often generated for display)
  accountSummary?: AccountSummaryItem[] | null;

  // Generation & Calculation Context (Optional but useful)
  generatedAt?: string | null; // ISO timestamp
  startReadingId?: string | null;
  endReadingId?: string | null;
  startReadingValue?: number | null;
  endReadingValue?: number | null;
  usageKwh?: number | null;
  billingRatePerKwh?: number | null; // Rate used for electricity calculation in *this* bill
  // BillItemConfigIdsUsed?: string[]; // Maybe store IDs of configs used

  // Denormalized data for easy display
  unitDetails?: Unit | null;
  buildingDetails?: Building | null;
  complexDetails?: (HousingComplex & { state?: string, stateCode?: string }) | null;
  companyDetails?: (RealEstateCompany & { logoUrl?: string, regnNo?: string, pan?: string, gstin?: string, sac?: string }) | null;
  userDetails?: { id: string; name: string; }[] | null; // Array of residents linked to the unit
}

/**
 * Represents a payment made towards a bill.
 */
export interface Payment {
  id: string;
  billId: string;
  userId: string; // Resident user who made the payment
  amountPaid: number;
  paymentDate: string; // ISO Date string
  paymentMode?: string | null;
  transactionId?: string | null;
  notes?: string | null;
  receivedByUserId?: string | null; // Staff user who recorded offline payment
  createdAt?: string | null; // ISO timestamp
}
