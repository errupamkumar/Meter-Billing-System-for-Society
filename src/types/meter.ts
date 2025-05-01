/**
 * @fileOverview Data type definitions for the application's entities.
 */

/**
 * Represents a Real Estate Company.
 */
export interface RealEstateCompany {
  id: string;
  name: string;
}

/**
 * Represents a Housing Complex.
 */
export interface HousingComplex {
  id: string;
  name: string;
  realEstateCompanyId: string; // Belongs to a Real Estate Company
  address: string;
}

/**
 * Represents a Building within a Housing Complex.
 */
export interface Building {
  id: string;
  name: string; // e.g., "Block A", "Tower West"
  housingComplexId: string; // Belongs to a Housing Complex
}

/**
 * Represents a Unit (Apartment) within a Building.
 */
export interface Unit {
  id: string;
  number: string; // e.g., "101", "A-205"
  buildingId: string; // Belongs to a Building
  ownerUserId?: string; // ID of the User who owns/resides here
}

/**
 * Represents a Common Area within a Building or Housing Complex.
 */
export interface CommonArea {
  id: string;
  name: string; // e.g., "Staircase", "Lift", "Park Lighting", "Street Lights"
  locationType: 'building' | 'complex';
  locationId: string; // ID of the Building or HousingComplex it belongs to
}

/**
 * Represents an Electric Meter.
 */
export interface Meter {
  id: string; // Unique meter identifier (e.g., serial number)
  type: 'unit' | 'building_common' | 'complex_common';
  ownerId: string; // ID of the Unit, Building (for common), or HousingComplex (for common)
  locationDescription: string; // User-friendly description, e.g., "Apt 101", "Block A - Staircase", "Complex Alpha - Street Lights"
  lastReading?: number;
  lastReadingDate?: string; // ISO date string
  // Add potentially useful denormalized fields if needed for display/filtering
  buildingId?: string;
  complexId?: string;
}

/**
 * Represents a Meter Reading entry.
 */
 export interface MeterReading {
  id: string;
  meterId: string; // Link to the Meter
  readingValue: number;
  readingDate: string; // ISO date string
  enteredBy: string; // Staff name or ID
  notes?: string;
  flagged?: boolean; // Indicates potential issue (e.g., lower than previous)
}
