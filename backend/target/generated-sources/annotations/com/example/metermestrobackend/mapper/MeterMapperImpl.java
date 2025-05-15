package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.MeterDto;
import com.example.metermestrobackend.model.Building;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.Meter;
import com.example.metermestrobackend.model.Unit;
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
public class MeterMapperImpl implements MeterMapper {

    @Override
    public MeterDto toDto(Meter meter) {
        if ( meter == null ) {
            return null;
        }

        MeterDto meterDto = new MeterDto();

        meterDto.setBuildingId( meterBuildingId( meter ) );
        meterDto.setComplexId( meterComplexId( meter ) );
        meterDto.setUnitNumber( meterUnitNumber( meter ) );
        meterDto.setBuildingName( meterBuildingName( meter ) );
        meterDto.setComplexName( meterComplexName( meter ) );
        meterDto.setLastReadingMonth( meter.getLastReadingMonth() );
        meterDto.setLastReadingYear( meter.getLastReadingYear() );
        meterDto.setId( meter.getId() );
        meterDto.setLastReading( meter.getLastReading() );
        meterDto.setLastReadingDate( meter.getLastReadingDate() );
        meterDto.setLocationDescription( meter.getLocationDescription() );
        meterDto.setType( meter.getType() );

        meterDto.setOwnerId( mapOwnerId(meter) );

        return meterDto;
    }

    @Override
    public List<MeterDto> toDto(List<Meter> meters) {
        if ( meters == null ) {
            return null;
        }

        List<MeterDto> list = new ArrayList<MeterDto>( meters.size() );
        for ( Meter meter : meters ) {
            list.add( toDto( meter ) );
        }

        return list;
    }

    @Override
    public Meter toEntity(MeterDto dto) {
        if ( dto == null ) {
            return null;
        }

        Meter meter = new Meter();

        meter.setId( dto.getId() );
        meter.setLastReading( dto.getLastReading() );
        meter.setLastReadingDate( dto.getLastReadingDate() );
        meter.setLocationDescription( dto.getLocationDescription() );
        meter.setType( dto.getType() );

        return meter;
    }

    private String meterBuildingId(Meter meter) {
        if ( meter == null ) {
            return null;
        }
        Building building = meter.getBuilding();
        if ( building == null ) {
            return null;
        }
        String id = building.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String meterComplexId(Meter meter) {
        if ( meter == null ) {
            return null;
        }
        HousingComplex complex = meter.getComplex();
        if ( complex == null ) {
            return null;
        }
        String id = complex.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String meterUnitNumber(Meter meter) {
        if ( meter == null ) {
            return null;
        }
        Unit unit = meter.getUnit();
        if ( unit == null ) {
            return null;
        }
        String number = unit.getNumber();
        if ( number == null ) {
            return null;
        }
        return number;
    }

    private String meterBuildingName(Meter meter) {
        if ( meter == null ) {
            return null;
        }
        Building building = meter.getBuilding();
        if ( building == null ) {
            return null;
        }
        String name = building.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String meterComplexName(Meter meter) {
        if ( meter == null ) {
            return null;
        }
        HousingComplex complex = meter.getComplex();
        if ( complex == null ) {
            return null;
        }
        String name = complex.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
