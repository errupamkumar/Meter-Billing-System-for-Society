/**
 * @fileOverview Data type definitions for the application's entities.
 */

/**
 * Represents a Real Estate Company.
 */
export interface RealEstateCompany {
  id: string;
  name: string;
  regnNo?: string; // Registration number
  address?: string; // Registered office address
  pan?: string; // PAN number
  gstin?: string; // GST Identification Number
  sac?: string; // Service Accounting Code
  logoUrl?: string; // URL for the company logo
}

/**
 * Represents a Housing Complex.
 */
export interface HousingComplex {
  id: string;
  name: string;
  realEstateCompanyId: string; // Belongs to a Real Estate Company
  address: string;
  state?: string; // e.g., Jharkhand
  stateCode?: string; // e.g., 20
}

/**
 * Represents a Building within a Housing Complex.
 */
export interface Building {
  id: string;
  name: string; // e.g., "Block A", "Tower West"
  housingComplexId: string; // Belongs to a Housing Complex
  type?: 'Flats' | 'Bungalow' | 'Duplex' | 'Villa' | 'Other'; // Type of building structure
}

/**
 * Represents a Unit (Apartment/Wing) within a Building.
 */
export interface Unit {
  id: string;
  number: string; // e.g., "101", "A-205", "Wing C"
  buildingId: string; // Belongs to a Building
  ownerUserId?: string; // ID of the User who owns/resides here
  /**
   * Area of the unit in square feet, used for maintenance and other area-based charges.
   */
  areaSqFt?: number;
}

/**
 * Represents a Common Area within a Building or Housing Complex.
 * (Potentially useful for allocating common area charges later)
 */
// export interface CommonArea {
//   id: string;
//   name: string; // e.g., "Staircase", "Lift", "Park Lighting", "Street Lights"
//   locationType: 'building' | 'complex';
//   locationId: string; // ID of the Building or HousingComplex it belongs to
// }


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

/**
 * Represents a User Account in the system, focusing on login and role.
 * Re-declared here from auth.ts for simplicity in meter.ts context if needed,
 * but ideally imported from a central auth types file.
 */
 export interface User {
  id: string;
  name: string;
  email?: string; // Email might not be needed everywhere
  // role?: 'admin' | 'staff' | 'user';
  // status?: 'active' | 'inactive';
}
