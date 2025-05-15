package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.lookup.ComplexLookupDto;
import com.example.metermestrobackend.model.HousingComplex;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2025-05-13T15:25:41+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
)
@Component
public class HousingComplexMapperImpl implements HousingComplexMapper {

    @Override
    public ComplexLookupDto toLookupDto(HousingComplex complex) {
        if ( complex == null ) {
            return null;
        }

        ComplexLookupDto complexLookupDto = new ComplexLookupDto();

        complexLookupDto.setAddress( complex.getAddress() );
        complexLookupDto.setId( complex.getId() );
        complexLookupDto.setName( complex.getName() );
        complexLookupDto.setState( complex.getState() );
        complexLookupDto.setStateCode( complex.getStateCode() );

        return complexLookupDto;
    }

    @Override
    public List<ComplexLookupDto> toLookupDto(List<HousingComplex> complexes) {
        if ( complexes == null ) {
            return null;
        }

        List<ComplexLookupDto> list = new ArrayList<ComplexLookupDto>( complexes.size() );
        for ( HousingComplex housingComplex : complexes ) {
            list.add( toLookupDto( housingComplex ) );
        }

        return list;
    }
}
