// Types for the Phase-1 community modules (bookings, social channels) and feature toggles.

export type FeatureKey =
  | 'BILLING'
  | 'METER_READINGS'
  | 'PAYMENTS'
  | 'NOTIFICATIONS'
  | 'SUPPORT'
  | 'BOOKINGS'
  | 'SOCIAL';

export type FeatureMap = Record<FeatureKey, boolean>;

export type UtilityType = 'ELECTRICITY' | 'WATER' | 'GAS' | 'BTU' | 'OTHER';

// --- Amenities & Bookings ---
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
  fee: number | string;
  active: boolean;
}

export type BookingStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'COMPLETED';

export interface AmenityBooking {
  id: string;
  amenityId: string;
  userId: string;
  unitId?: string | null;
  startAt: string;
  endAt: string;
  status: BookingStatus;
  fee: number | string;
  notes?: string | null;
  decidedByUserId?: string | null;
  decidedAt?: string | null;
  createdAt: string;
}

// --- Social channels ---
export type ChannelType = 'ANNOUNCEMENT' | 'DISCUSSION' | 'INTEREST_GROUP';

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

// --- Notifications broadcast ---
export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PUSH';
export type NotificationCategory =
  | 'GENERAL'
  | 'BILLING'
  | 'BOOKING'
  | 'MAINTENANCE'
  | 'SOCIAL'
  | 'EMERGENCY';
