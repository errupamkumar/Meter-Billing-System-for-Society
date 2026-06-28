package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.ComplexLookupDto;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.RealEstateCompany;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-06-28T16:24:57+0530",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Azul Systems, Inc.)"
)
@Component
public class ComplexLookupMapperImpl implements ComplexLookupMapper {

    @Override
    public ComplexLookupDto toDto(HousingComplex complex) {
        if ( complex == null ) {
            return null;
        }

        ComplexLookupDto complexLookupDto = new ComplexLookupDto();

        complexLookupDto.setRealEstateCompanyId( complexRealEstateCompanyId( complex ) );
        complexLookupDto.setId( complex.getId() );
        complexLookupDto.setName( complex.getName() );
        complexLookupDto.setAddress( complex.getAddress() );
        complexLookupDto.setState( complex.getState() );
        complexLookupDto.setStateCode( complex.getStateCode() );

        return complexLookupDto;
    }

    @Override
    public List<ComplexLookupDto> toDto(List<HousingComplex> complexes) {
        if ( complexes == null ) {
            return null;
        }

        List<ComplexLookupDto> list = new ArrayList<ComplexLookupDto>( complexes.size() );
        for ( HousingComplex housingComplex : complexes ) {
            list.add( toDto( housingComplex ) );
        }

        return list;
    }

    @Override
    public HousingComplex toEntity(ComplexLookupDto dto) {
        if ( dto == null ) {
            return null;
        }

        HousingComplex housingComplex = new HousingComplex();

        housingComplex.setId( dto.getId() );
        housingComplex.setName( dto.getName() );
        housingComplex.setAddress( dto.getAddress() );
        housingComplex.setState( dto.getState() );
        housingComplex.setStateCode( dto.getStateCode() );

        return housingComplex;
    }

    private String complexRealEstateCompanyId(HousingComplex housingComplex) {
        if ( housingComplex == null ) {
            return null;
        }
        RealEstateCompany realEstateCompany = housingComplex.getRealEstateCompany();
        if ( realEstateCompany == null ) {
            return null;
        }
        String id = realEstateCompany.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }
}
