/**
 * @fileOverview Data type definitions for the application's core entities (excluding Auth/User).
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
  type?: string;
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
  /**
   * Area of the unit in square feet, used for maintenance and other area-based charges.
   * Example: 1340.00
   */
  areaSqFt?: number;
}

/**
 * Represents the association between a User and a Unit.
 * Define User type separately (e.g., in auth.ts or a dedicated user type file).
 */
export interface UnitResident {
    unitId: string;
    userId: string;
    relationshipType?: 'OWNER' | 'TENANT' | 'FAMILY_MEMBER' | 'RESIDENT'; // Use uppercase to match backend likely enum
}


/**
 * Represents an Electric Meter.
 */
export interface Meter {
  id: string; // Unique meter identifier (e.g., serial number)
  type: 'UNIT' | 'BUILDING_COMMON' | 'COMPLEX_COMMON'; // Use uppercase to match backend likely enum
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
  enteredByUserId: string;
  notes?: string;
  /**
   * Indicates a potential issue with the reading that requires review
   * (e.g., value is lower than the previous reading).
   */
  flagged?: boolean;
}
