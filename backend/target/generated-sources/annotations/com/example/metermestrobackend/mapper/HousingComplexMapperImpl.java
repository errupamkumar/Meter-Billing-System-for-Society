package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.lookup.ComplexLookupDto;
import com.example.metermestrobackend.model.HousingComplex;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2025-05-07T14:34:45+0530",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 17.0.10 (OpenLogic)"
)
@Component
public class HousingComplexMapperImpl implements HousingComplexMapper {

    @Override
    public ComplexLookupDto toLookupDto(HousingComplex complex) {
        if ( complex == null ) {
            return null;
        }

        ComplexLookupDto complexLookupDto = new ComplexLookupDto();

        complexLookupDto.setId( complex.getId() );
        complexLookupDto.setName( complex.getName() );
        complexLookupDto.setAddress( complex.getAddress() );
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
