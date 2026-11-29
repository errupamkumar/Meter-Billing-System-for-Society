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
    date = "2026-11-29T15:28:21+0530",
    comments = "version: 1.6.3, compiler: javac, environment: Java 21.0.8 (Oracle Corporation)"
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
        RealEstateCompany realEstateCompany = housingComplex.getRealEstateCompany();
        if ( realEstateCompany == null ) {
            return null;
        }
        return realEstateCompany.getId();
    }
}
