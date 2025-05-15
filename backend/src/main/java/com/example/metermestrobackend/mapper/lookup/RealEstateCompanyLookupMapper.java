package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.RealEstateCompanyLookupDto;
import com.example.metermestrobackend.model.RealEstateCompany;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface RealEstateCompanyLookupMapper {
    RealEstateCompanyLookupDto toDto(RealEstateCompany company);
    List<RealEstateCompanyLookupDto> toDto(List<RealEstateCompany> companies);

    RealEstateCompany toEntity(RealEstateCompanyLookupDto companyDto);
}
