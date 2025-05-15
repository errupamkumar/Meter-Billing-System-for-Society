/**
 * @fileOverview Data type definitions related to billing.
 */
import type { Unit, Building, HousingComplex, RealEstateCompany, MeterReading, User as UserType } from './meter'; // Import related types
// BillDto and BillDetailsLineItemDto are now imported from dto.ts
import type { BillDto as MainBillDto, BillDetailsLineItemDto as MainBillDetailsLineItemDto } from './dto';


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
  calculationBasis: 'area' | 'fixed_amount' | 'usage' | 'other' | 'complex_weighted_capacity'; // How to use the rate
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
 * Re-exporting from dto.ts for local module usage if preferred, or can directly use from dto.ts
 */
export type BillDetailsLineItem = MainBillDetailsLineItemDto;


/**
 * Represents the summary of account activity for previous months (often shown on bill).
 */
export interface AccountSummaryItem {
    month: string; // e.g., "Jan 24"
    amountDue: number;
    amountPaid: number;
}


/**
 * Represents a generated Bill for a specific Unit.
 * Re-exporting from dto.ts for local module usage if preferred, or can directly use from dto.ts
 */
export type Bill = MainBillDto;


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