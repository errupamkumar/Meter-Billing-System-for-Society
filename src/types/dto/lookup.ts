/**
 * @fileOverview DTO types specifically for lookup/dropdown data.
 */

export interface ComplexLookupDto {
    id: string;
    name: string;
    address?: string; // Optional fields from backend DTO
    state?: string;
    stateCode?: string;
    realEstateCompanyId?: string; // Added to potentially link back
}

export interface BuildingLookupDto {
    id: string;
    name: string;
    type?: string;
    complexId?: string; // Added to potentially link back
}

export interface UnitLookupDto {
    id: string;
    number: string;
    areaSqFt?: number | string; // BigDecimal can be string
    residentName?: string; // Denormalized primary resident name
    buildingId?: string; // Added to potentially link back
}

export interface RealEstateCompanyLookupDto {
    id: string;
    name: string;
    // Add other fields if needed by lookups, but keep it minimal
    // regnNo?: string;
    // address?: string;
    // pan?: string;
    // gstin?: string;
    // sac?: string;
    // logoUrl?: string;
}

export interface UserLookupDto {
    id: string;
    name: string;
    email: string;
    // Add role or status if needed for specific lookups
}
