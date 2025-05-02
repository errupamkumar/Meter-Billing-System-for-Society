package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.ComplexLookupDto;
import com.example.metermestrobackend.model.HousingComplex;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface ComplexLookupMapper {
    ComplexLookupDto toDto(HousingComplex complex);
    List<ComplexLookupDto> toDto(List<HousingComplex> complexes);
}
