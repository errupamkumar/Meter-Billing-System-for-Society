package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.ComplexLookupDto;
import com.example.metermestrobackend.model.HousingComplex;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface ComplexLookupMapper {

    @Mapping(target = "realEstateCompanyId", source = "realEstateCompany.id")
    ComplexLookupDto toDto(HousingComplex complex);

    List<ComplexLookupDto> toDto(List<HousingComplex> complexes);

    // Added mapping back to Entity (ignoring relations handled in service)
    @Mapping(target = "realEstateCompany", ignore = true)
    @Mapping(target = "buildings", ignore = true)
    @Mapping(target = "commonMeters", ignore = true)
    HousingComplex toEntity(ComplexLookupDto dto);
}
