/**
 * API contracts, mirrored from the Spring Boot DTOs and verified against live responses
 * (see docs/MIGRATION.md, "API contract notes"). BigDecimal fields are typed `Numeric`
 * because Jackson may serialize them as numbers or strings.
 *
 * Note: Lombok `boolean isX` fields are exposed by Jackson as `x` (e.g. `taxable`, `active`).
 */
import type { Numeric } from '@/lib/format';

// ---------------------------------------------------------------- enums
export type AccountRole = 'ADMIN' | 'STAFF' | 'RESIDENT' | 'ACCOUNTANT' | 'BILLING_USER' | 'VIEWER';
export type AccountStatus = 'ACTIVE' | 'INACTIVE';
export type RelationshipType = 'OWNER' | 'TENANT' | 'FAMILY_MEMBER' | 'RESIDENT';
export type MeterType = 'UNIT' | 'BUILDING_COMMON' | 'COMPLEX_COMMON';
export type UtilityType = 'ELECTRICITY' | 'WATER' | 'GAS' | 'BTU' | 'OTHER';
export type CalculationBasis = 'AREA' | 'FIXED_AMOUNT' | 'USAGE' | 'COMPLEX_WEIGHTED_CAPACITY' | 'OTHER' | 'PERCENT_OF_HEAD';
export type RatePeriod = 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'ANNUAL';
export type Applicability = 'ALL' | 'OWNER_OCCUPIED' | 'TENANT_OCCUPIED';
export type BillStatus = 'DRAFT' | 'GENERATED' | 'SENT' | 'PAID' | 'PARTIALLY_PAID' | 'OVERDUE' | 'CANCELLED';
export type UnitBillStatus = 'NOT_GENERATED' | BillStatus;
export type TicketCategory = 'PLUMBING' | 'ELECTRICAL' | 'GENERAL_MAINTENANCE' | 'BILLING_QUERY' | 'OTHER';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type BookingStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
export type ChannelType = 'ANNOUNCEMENT' | 'DISCUSSION' | 'INTEREST_GROUP';
export type NotificationTargetType = 'USER' | 'BUILDING' | 'COMPLEX' | 'ROLE' | 'ALL_RESIDENTS' | 'ALL_STAFF' | 'GLOBAL';
export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PUSH';
export type NotificationCategory = 'GENERAL' | 'BILLING' | 'BOOKING' | 'MAINTENANCE' | 'SOCIAL' | 'EMERGENCY';
export type LedgerEntryType = 'DEBIT' | 'CREDIT' | 'OPENING_BALANCE';
export type FeatureKey = 'BILLING' | 'METER_READINGS' | 'PAYMENTS' | 'NOTIFICATIONS' | 'SUPPORT' | 'BOOKINGS' | 'SOCIAL' | 'ACCOUNTING';
export type FeatureMap = Record<FeatureKey, boolean>;

// ---------------------------------------------------------------- auth
export interface LoginResponse {
  token: string;
  userId: string;
  name: string;
  email: string;
  role: 'admin' | 'staff' | 'resident';
  status: AccountStatus;
  societyId: string | null;
}

// ---------------------------------------------------------------- property hierarchy
export interface Company {
  id: string;
  name: string;
  regnNo?: string | null;
  address?: string | null;
  pan?: string | null;
  gstin?: string | null;
  sac?: string | null;
  logoUrl?: string | null;
}

export interface Complex {
  id: string;
  name: string;
  address?: string | null;
  state?: string | null;
  stateCode?: string | null;
  realEstateCompanyId?: string | null;
}

export interface Building {
  id: string;
  name: string;
  type?: string | null;
  housingComplexId: string;
  housingComplexName?: string | null;
  meterCapacityWatts?: number | null;
}

export interface UnitResidentInfo {
  userId: string;
  name?: string | null;
  relationshipType?: RelationshipType | null;
}

export interface Unit {
  id: string;
  number: string;
  buildingId: string;
  buildingName?: string | null;
  complexName?: string | null;
  areaSqFt: Numeric;
  residents?: UnitResidentInfo[];
}

export interface BuildingLookup {
  id: string;
  name: string;
  type?: string | null;
}

export interface UnitLookup {
  id: string;
  number: string;
  areaSqFt?: Numeric;
  residentName?: string | null;
}

// ---------------------------------------------------------------- people
export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: AccountRole;
  status: AccountStatus;
}

export interface ResidentDetail {
  userId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  unitId?: string | null;
  unitNumber?: string | null;
  areaSqFt?: Numeric;
  relationshipType?: string | null;
  buildingId?: string | null;
  buildingName?: string | null;
  buildingType?: string | null;
  complexId?: string | null;
  complexName?: string | null;
  complexAddress?: string | null;
  complexState?: string | null;
  complexStateCode?: string | null;
  companyId?: string | null;
  companyName?: string | null;
}

// ---------------------------------------------------------------- meters
export interface Meter {
  id: string;
  type: MeterType;
  utilityType?: UtilityType | null;
  ownerId: string;
  locationDescription: string;
  lastReading?: Numeric;
  lastReadingDate?: string | null;
  lastReadingYear?: number | null;
  lastReadingMonth?: number | null;
  buildingId?: string | null;
  complexId?: string | null;
  unitNumber?: string | null;
  buildingName?: string | null;
  complexName?: string | null;
}

export interface MeterReading {
  id: string;
  meterId: string;
  meterLocationDescription?: string | null;
  meterType?: MeterType | null;
  readingValue: Numeric;
  readingDate: string;
  readingYear?: number | null;
  readingMonth?: number | null;
  enteredByUserId?: string | null;
  enteredByUserName?: string | null;
  notes?: string | null;
  flagged?: boolean;
}

// ---------------------------------------------------------------- billing
export interface BillItemConfig {
  id: string;
  description: string;
  housingComplexId?: string | null;
  buildingType?: string | null;
  rate: Numeric;
  rateUnit: string;
  calculationBasis: CalculationBasis;
  taxable: boolean;
  validFrom: string;
  validUntil?: string | null;
  displayOrder?: number | null;
  sacCode?: string | null;
  /** How often the rate is stated (billed monthly, pro rata). Empty means monthly. */
  ratePeriod?: RatePeriod | null;
  /** Which units the head applies to, by occupancy. Empty means all units. */
  applicability?: Applicability | null;
  /** For PERCENT_OF_HEAD: the charge head this one is a percentage of. */
  baseConfigId?: string | null;
}

export type BillItemConfigInput = Omit<BillItemConfig, 'id'>;

// ---------------------------------------------------------------- billing profile (bill format and rules)
export type BillDateRule = 'GENERATION_DATE' | 'FIRST_OF_PERIOD';
export type DueRule = 'DAYS_AFTER_BILL_DATE' | 'DAY_OF_MONTH';
export type InterestMethod = 'NONE' | 'FLAT_PERCENT' | 'ANNUAL_RATE_MONTHLY' | 'ANNUAL_RATE_DAILY' | 'FIXED_AMOUNT';
export type Rounding = 'NONE' | 'NEAREST_RUPEE' | 'UP_RUPEE' | 'DOWN_RUPEE';
export type BillLayout = 'CLASSIC_GST' | 'SOCIETY_STANDARD';

export interface BillingProfile {
  billNumberFormat: string;
  billNumberPrefix: string | null;
  billNumberPadding: number;
  fyStartMonth: number;
  billDateRule: BillDateRule;
  dueRule: DueRule;
  dueDayOfMonth: number;
  interestMethod: InterestMethod;
  interestRateAnnual: number;
  interestFixedAmount: number;
  interestGraceDays: number;
  interestLabel: string;
  interestRounding: Rounding;
  gstApplicable: boolean;
  lineRounding: Rounding;
  totalRounding: Rounding;
  layout: BillLayout;
  billTitle: string;
  registrationNumber: string | null;
  unitLabel: string;
  commercialUnitLabel: string;
  showZeroLines: boolean;
  notes: string | null;
  payeeName: string | null;
  bankDetails: string | null;
  signatoryFor: string | null;
  signatoryTitle: string | null;
  footerNote: string | null;
  maxInterestRateAnnual: number;
  maxPercentOfHead: number;
  /** Read-only: an example bill number in this format. */
  sampleBillNumber?: string;
  /** Read-only: compliance and consistency warnings (never blocking). */
  warnings?: string[];
}

export interface UnitChargeOverride {
  id: string;
  unitId: string;
  billItemConfigId: string;
  amount: Numeric | null;
  excluded: boolean;
  note: string | null;
}

export interface BillLineItem {
  id: string;
  billItemConfigId?: string | null;
  description: string;
  rate?: Numeric;
  rateUnit?: string | null;
  quantity?: Numeric;
  calculationBasis: CalculationBasis;
  taxable: boolean;
  taxableAmount: Numeric;
  nonTaxableAmount: Numeric;
  total: Numeric;
  displayOrder?: number | null;
  sacCode?: string | null;
}

export interface Bill {
  id: string;
  unitId: string;
  billNumber: string;
  billDate: string;
  billMonth: number;
  billYear: number;
  dueDate: string;
  billPeriodStart: string;
  billPeriodEnd: string;
  previousDues: Numeric;
  credits: Numeric;
  balanceCarriedForward: Numeric;
  delayedPaymentCharges: Numeric;
  currentCharges: Numeric;
  amountDue: Numeric;
  amountDueInWords?: string | null;
  details: BillLineItem[];
  taxableAmountTotal: Numeric;
  nonTaxableAmountTotal: Numeric;
  cgstRate?: Numeric;
  sgstRate?: Numeric;
  igstRate?: Numeric;
  cgstAmount: Numeric;
  sgstAmount: Numeric;
  igstAmount?: Numeric;
  totalGstAmount: Numeric;
  /** Rounding of the total to whole rupees, when the society rounds bills. */
  roundOff?: Numeric;
  /** Printed name of the interest line, e.g. "Interest@21%". */
  interestLabel?: string | null;
  status: BillStatus;
  paymentDate?: string | null;
  usageKwh?: Numeric;
  billingRatePerKwh?: Numeric;
  startReading?: MeterReading | null;
  endReading?: MeterReading | null;
  generatedAt?: string | null;
  unitDetails?: UnitLookup | null;
  buildingDetails?: BuildingLookup | null;
  complexDetails?: Complex | null;
  companyDetails?: Company | null;
}

export interface UnitBillingStatus {
  unitId: string;
  unitNumber: string;
  residentName?: string | null;
  buildingName?: string | null;
  complexName?: string | null;
  currentBillStatus?: UnitBillStatus | null;
  existingBillId?: string | null;
  areaSqFt?: Numeric;
}

export interface MonthlyBillGenerationRequest {
  complexId: string;
  billYear: number;
  billMonth: number;
  totalCurrentCommonReading?: number | null;
  totalLastCommonReading?: number | null;
  selectedBillItemConfigIds: string[];
  targetUnitIds?: string[] | null;
}

export interface MonthlyBillGenerationResponse {
  billsGenerated: number;
  billsUpdated: number;
  unitsProcessed: number;
  totalAmountBilled: Numeric;
  message: string;
}

export interface GlobalSettings {
  id?: number;
  societyId?: string | null;
  gstRate: number;
  lateFeePercentage: number;
  paymentGatewayEnabled: boolean;
  electricityRate: number;
  reminderDaysBeforeDueDate: number;
  defaultDueDaysOffset: number;
}

// ---------------------------------------------------------------- payments & ledger
export interface Payment {
  id: string;
  billId: string;
  userId: string;
  userName?: string | null;
  amountPaid: Numeric;
  paymentDate: string;
  paymentMode?: string | null;
  transactionId?: string | null;
  notes?: string | null;
  receivedByUserId?: string | null;
  receivedByUserName?: string | null;
  createdAt?: string | null;
}

export interface PaymentOrder {
  enabled: boolean;
  keyId?: string;
  orderId?: string;
  amount?: number;
  currency?: string;
  billNumber?: string;
}

export interface LedgerEntry {
  id?: string;
  userId: string;
  userName?: string | null;
  unitId: string;
  unitNumber?: string | null;
  entryDate: string;
  documentNumber?: string | null;
  narration: string;
  entryType: LedgerEntryType;
  debitAmount?: Numeric;
  creditAmount?: Numeric;
  balanceAfterTransaction: Numeric;
  relatedBillId?: string | null;
  relatedPaymentId?: string | null;
}

// ---------------------------------------------------------------- dashboards
export interface AdminDashboardStats {
  totalUsers: number;
  totalUnits: number;
  totalBuildings: number;
  totalComplexes: number;
  metersWithRecentReadings: number;
  flaggedReadingsCount: number;
}

export interface StaffDashboardStats {
  readingsDue: number;
  readingsEnteredToday: number;
  flaggedReadings: number;
}

export interface ResidentDashboard {
  currentReadingValue?: Numeric;
  currentReadingDate?: string | null;
  lastMonthUsageKwh?: Numeric;
  currentBillAmountDue?: Numeric;
  currentBillDueDate?: string | null;
  currentBillStatus?: BillStatus | null;
  currentBillId?: string | null;
  unitId?: string | null;
  unitNumber?: string | null;
  buildingName?: string | null;
  complexName?: string | null;
}

// ---------------------------------------------------------------- notifications
export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  senderName?: string | null;
  createdAt: string;
  read: boolean;
  targetDescription?: string | null;
  targetType?: NotificationTargetType | null;
  targetId?: string | null;
}

export interface CreateNotificationRequest {
  title: string;
  message: string;
  targetType: NotificationTargetType;
  targetUserId?: string;
  targetBuildingId?: string;
  targetComplexId?: string;
  targetRole?: AccountRole;
}

export interface BroadcastRequest {
  title: string;
  message: string;
  category: NotificationCategory;
  channels: NotificationChannel[];
}

// ---------------------------------------------------------------- support
export interface TicketComment {
  id: string;
  supportTicketId?: string;
  commenterUserId: string;
  commenterName: string;
  text: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  residentUserId: string;
  residentName: string;
  assignedStaffUserId?: string | null;
  assignedStaffName?: string | null;
  title: string;
  description: string;
  category: TicketCategory;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  comments?: TicketComment[];
}

// ---------------------------------------------------------------- amenities & community
export interface Amenity {
  id: string;
  name: string;
  description?: string | null;
  category?: string | null;
  maxConcurrentBookings: number;
  openingTime?: string | null;
  closingTime?: string | null;
  advanceBookingDays: number;
  requiresApproval: boolean;
  fee: Numeric;
  active: boolean;
}

export interface AmenityBooking {
  id: string;
  amenityId: string;
  userId: string;
  unitId?: string | null;
  startAt: string;
  endAt: string;
  status: BookingStatus;
  fee: Numeric;
  notes?: string | null;
  decidedByUserId?: string | null;
  decidedAt?: string | null;
  createdAt: string;
}

export interface Channel {
  id: string;
  name: string;
  description?: string | null;
  type: ChannelType;
  createdByUserId?: string | null;
  createdAt: string;
}

export interface Post {
  id: string;
  channelId: string;
  authorUserId: string;
  body: string;
  pinned: boolean;
  createdAt: string;
}

export interface PostComment {
  id: string;
  postId: string;
  authorUserId: string;
  body: string;
  createdAt: string;
}

// ---------------------------------------------------------------- society & integrations
export interface SocietyBranding {
  displayName?: string | null;
  logoUrl?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  accentColor?: string | null;
}

export interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  userId?: string | null;
  userName?: string | null;
  createdAt: string;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  active: boolean;
}

export interface CreatedApiKey {
  fullApiKey: string;
  apiKeyDetails: ApiKey;
}

export interface SalesforceConfig {
  id?: string;
  clientId: string;
  clientSecret: string;
  instanceUrl: string;
  isEnabled: boolean;
  lastValidatedAt?: string | null;
}

export interface Society {
  id: string;
  name: string;
  state?: string | null;
  [key: string]: unknown;
}

export interface OnboardSocietyRequest {
  societyName: string;
  address?: string;
  state?: string;
  stateCode?: string;
  companyName: string;
  gstin?: string;
  pan?: string;
  regnNo?: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}
