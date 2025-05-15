package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.RealEstateCompanyLookupDto;
import com.example.metermestrobackend.model.RealEstateCompany;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2025-05-13T15:25:43+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
)
@Component
public class RealEstateCompanyLookupMapperImpl implements RealEstateCompanyLookupMapper {

    @Override
    public RealEstateCompanyLookupDto toDto(RealEstateCompany company) {
        if ( company == null ) {
            return null;
        }

        RealEstateCompanyLookupDto realEstateCompanyLookupDto = new RealEstateCompanyLookupDto();

        realEstateCompanyLookupDto.setAddress( company.getAddress() );
        realEstateCompanyLookupDto.setGstin( company.getGstin() );
        realEstateCompanyLookupDto.setId( company.getId() );
        realEstateCompanyLookupDto.setLogoUrl( company.getLogoUrl() );
        realEstateCompanyLookupDto.setName( company.getName() );
        realEstateCompanyLookupDto.setPan( company.getPan() );
        realEstateCompanyLookupDto.setRegnNo( company.getRegnNo() );
        realEstateCompanyLookupDto.setSac( company.getSac() );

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

        realEstateCompany.setAddress( companyDto.getAddress() );
        realEstateCompany.setGstin( companyDto.getGstin() );
        realEstateCompany.setId( companyDto.getId() );
        realEstateCompany.setLogoUrl( companyDto.getLogoUrl() );
        realEstateCompany.setName( companyDto.getName() );
        realEstateCompany.setPan( companyDto.getPan() );
        realEstateCompany.setRegnNo( companyDto.getRegnNo() );
        realEstateCompany.setSac( companyDto.getSac() );

        return realEstateCompany;
    }
}
