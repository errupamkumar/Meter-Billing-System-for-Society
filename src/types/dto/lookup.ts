/**
 * @fileOverview DTO types specifically for lookup/dropdown data.
 */

export interface ComplexLookupDto {
    id: string;
    name: string;
    address?: string; // Optional fields from backend DTO
    state?: string;
    stateCode?: string;
}

export interface BuildingLookupDto {
    id: string;
    name: string;
    type?: string;
}

export interface UnitLookupDto {
    id: string;
    number: string;
    areaSqFt?: number | string; // BigDecimal can be string
    residentName?: string; // Denormalized primary resident name
}

export interface RealEstateCompanyLookupDto {
    id: string;
    name: string;
    regnNo?: string;
    address?: string;
    pan?: string;
    gstin?: string;
    sac?: string;
    logoUrl?: string;
}

// Add other lookup DTOs as needed (e.g., UserLookupDto)
