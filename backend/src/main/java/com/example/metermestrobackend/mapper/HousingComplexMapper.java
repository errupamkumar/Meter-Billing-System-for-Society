package com.example.metermestrobackend.mapper;

// Simple placeholder mapper if not already present
// Adjust imports and mappings based on your actual DTOs if they exist

import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.dto.lookup.ComplexLookupDto; // Use a lookup DTO
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface HousingComplexMapper {

    // Map to a simple Lookup DTO
    // Removed erroneous mapping: @Mapping(target="realEstateCompanyId", source="realEstateCompany.id")
    ComplexLookupDto toLookupDto(HousingComplex complex);

    List<ComplexLookupDto> toLookupDto(List<HousingComplex> complexes);

    // Add mapping back to Entity if needed, likely ignoring nested lists
    // @Mapping(target = "realEstateCompany", ignore = true)
    // @Mapping(target = "buildings", ignore = true)
    // @Mapping(target = "commonMeters", ignore = true)
    // HousingComplex toEntity(ComplexLookupDto dto);
}
