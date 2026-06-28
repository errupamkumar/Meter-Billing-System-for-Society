package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.RealEstateCompanyLookupDto;
import com.example.metermestrobackend.model.RealEstateCompany;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-06-28T16:24:56+0530",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Azul Systems, Inc.)"
)
@Component
public class RealEstateCompanyLookupMapperImpl implements RealEstateCompanyLookupMapper {

    @Override
    public RealEstateCompanyLookupDto toDto(RealEstateCompany company) {
        if ( company == null ) {
            return null;
        }

        RealEstateCompanyLookupDto realEstateCompanyLookupDto = new RealEstateCompanyLookupDto();

        realEstateCompanyLookupDto.setId( company.getId() );
        realEstateCompanyLookupDto.setName( company.getName() );
        realEstateCompanyLookupDto.setRegnNo( company.getRegnNo() );
        realEstateCompanyLookupDto.setAddress( company.getAddress() );
        realEstateCompanyLookupDto.setPan( company.getPan() );
        realEstateCompanyLookupDto.setGstin( company.getGstin() );
        realEstateCompanyLookupDto.setSac( company.getSac() );
        realEstateCompanyLookupDto.setLogoUrl( company.getLogoUrl() );

        return realEstateCompanyLookupDto;
    }

    @Override
    public List<RealEstateCompanyLookupDto> toDto(List<RealEstateCompany> companies) {
        if ( companies == null ) {
            return null;
        }

        List<RealEstateCompanyLookupDto> list = new ArrayList<RealEstateCompanyLookupDto>( companies.size() );
        for ( RealEstateCompany realEstateCompany : companies ) {
            list.add( toDto( realEstateCompany ) );
        }

        return list;
    }

    @Override
    public RealEstateCompany toEntity(RealEstateCompanyLookupDto companyDto) {
        if ( companyDto == null ) {
            return null;
        }

        RealEstateCompany realEstateCompany = new RealEstateCompany();

        realEstateCompany.setId( companyDto.getId() );
        realEstateCompany.setName( companyDto.getName() );
        realEstateCompany.setRegnNo( companyDto.getRegnNo() );
        realEstateCompany.setAddress( companyDto.getAddress() );
        realEstateCompany.setPan( companyDto.getPan() );
        realEstateCompany.setGstin( companyDto.getGstin() );
        realEstateCompany.setSac( companyDto.getSac() );
        realEstateCompany.setLogoUrl( companyDto.getLogoUrl() );

        return realEstateCompany;
    }
}
