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
  name: string; // e.g., "Block A", "Tower West", "BX/12 Daisy"
  housingComplexId: string; // Belongs to a Housing Complex
  /**
   * Type of building structure, e.g., 'Flats', 'Bungalow', 'Duplex', 'Villa'.
   */
  type?: string; // Changed from specific enum to string for flexibility
}

/**
 * Represents a Unit (Apartment/Wing) within a Building.
 */
export interface Unit {
  id: string;
  /**
   * The identifier of the unit within the building, e.g., "101", "A-205", "Wing C".
   */
  number: string;
  buildingId: string; // Belongs to a Building
  ownerUserId?: string; // ID of the User who owns/resides here (resident)
  /**
   * Area of the unit in square feet, used for maintenance and other area-based charges.
   * Example: 1340.00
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
  /**
   * ID of the Unit (for unit meter), Building (for building common meter),
   * or HousingComplex (for complex common meter) this meter serves.
   */
  ownerId: string;
  /**
   * User-friendly description of the meter's location or purpose.
   * Examples: "Apt 101", "Block A - Staircase", "Complex Alpha - Street Lights North"
   */
  locationDescription: string;
  lastReading?: number;
  lastReadingDate?: string; // ISO date string
  // Add potentially useful denormalized fields if needed for display/filtering
  buildingId?: string; // Denormalized: Building ID this meter is associated with (directly or via unit)
  complexId?: string; // Denormalized: Complex ID this meter is associated with
}

/**
 * Represents a Meter Reading entry.
 */
 export interface MeterReading {
  id: string;
  meterId: string; // Link to the Meter
  readingValue: number;
  readingDate: string; // ISO date string
  /**
   * ID of the staff user who entered the reading.
   */
  enteredBy: string;
  notes?: string;
  /**
   * Indicates a potential issue with the reading that requires review
   * (e.g., value is lower than the previous reading).
   */
  flagged?: boolean;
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
  role?: 'admin' | 'staff' | 'user'; // Add role if needed in this context
  status?: 'active' | 'inactive'; // Add status if needed
}

```