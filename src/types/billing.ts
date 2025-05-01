/**
 * @fileOverview Data type definitions related to billing.
 */

/**
 * Represents a generated Bill for a specific Unit.
 */
export interface Bill {
  id: string; // Unique bill identifier
  unitId: string; // ID of the Unit being billed
  userId?: string; // ID of the resident User (if known/assigned)
  billPeriodStart: string; // ISO date string
  billPeriodEnd: string; // ISO date string (often the date of the latest reading)
  billDate: string; // ISO date string (when the bill was generated)
  dueDate: string; // ISO date string
  amountDue: number; // Total amount including usage and potentially common area charges
  usageKwh: number; // kWh consumed during the period based on meter readings
  status: 'Paid' | 'Due' | 'Overdue' | 'Draft'; // Status of the bill
  paymentDate?: string; // ISO date string if paid

  // Optional fields for clarity and calculation traceability
  startReadingId?: string; // ID of the MeterReading used as the start value
  endReadingId?: string; // ID of the MeterReading used as the end value
  startReadingValue?: number; // Meter value at the start of the period
  endReadingValue?: number; // Meter value at the end of the period
  billingRatePerKwh?: number; // Rate applied at the time of generation
  commonAreaCharge?: number; // Portion of common area costs allocated to this unit (if applicable)
  lateFeeApplied?: number; // Amount of late fee added (if applicable)
}
