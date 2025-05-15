package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.MeterReadingDto;
import com.example.metermestrobackend.model.Meter;
import com.example.metermestrobackend.model.MeterReading;
import com.example.metermestrobackend.model.User;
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
public class MeterReadingMapperImpl implements MeterReadingMapper {

    @Override
    public MeterReadingDto toDto(MeterReading meterReading) {
        if ( meterReading == null ) {
            return null;
        }

        MeterReadingDto meterReadingDto = new MeterReadingDto();

        meterReadingDto.setMeterId( meterReadingMeterId( meterReading ) );
        meterReadingDto.setMeterLocationDescription( meterReadingMeterLocationDescription( meterReading ) );
        meterReadingDto.setMeterType( meterReadingMeterType( meterReading ) );
        meterReadingDto.setEnteredByUserId( meterReadingEnteredByUserId( meterReading ) );
        meterReadingDto.setEnteredByUserName( meterReadingEnteredByUserName( meterReading ) );
        meterReadingDto.setReadingMonth( meterReading.getReadingMonth() );
        meterReadingDto.setReadingYear( meterReading.getReadingYear() );
        meterReadingDto.setFlagged( meterReading.getFlagged() );
        meterReadingDto.setId( meterReading.getId() );
        meterReadingDto.setNotes( meterReading.getNotes() );
        meterReadingDto.setReadingDate( meterReading.getReadingDate() );
        meterReadingDto.setReadingValue( meterReading.getReadingValue() );

        return meterReadingDto;
    }

    @Override
    public List<MeterReadingDto> toDto(List<MeterReading> meterReadings) {
        if ( meterReadings == null ) {
            return null;
        }

        List<MeterReadingDto> list = new ArrayList<MeterReadingDto>( meterReadings.size() );
        for ( MeterReading meterReading : meterReadings ) {
            list.add( toDto( meterReading ) );
        }

        return list;
    }

    @Override
    public MeterReading toEntity(MeterReadingDto dto) {
        if ( dto == null ) {
            return null;
        }

        MeterReading meterReading = new MeterReading();

        meterReading.setFlagged( dto.getFlagged() );
        meterReading.setId( dto.getId() );
        meterReading.setNotes( dto.getNotes() );
        meterReading.setReadingDate( dto.getReadingDate() );
        meterReading.setReadingValue( dto.getReadingValue() );

        return meterReading;
    }

    private String meterReadingMeterId(MeterReading meterReading) {
        if ( meterReading == null ) {
            return null;
        }
        Meter meter = meterReading.getMeter();
        if ( meter == null ) {
            return null;
        }
        String id = meter.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String meterReadingMeterLocationDescription(MeterReading meterReading) {
        if ( meterReading == null ) {
            return null;
        }
        Meter meter = meterReading.getMeter();
        if ( meter == null ) {
            return null;
        }
        String locationDescription = meter.getLocationDescription();
        if ( locationDescription == null ) {
            return null;
        }
        return locationDescription;
    }

    private Meter.MeterType meterReadingMeterType(MeterReading meterReading) {
        if ( meterReading == null ) {
            return null;
        }
        Meter meter = meterReading.getMeter();
        if ( meter == null ) {
            return null;
        }
        Meter.MeterType type = meter.getType();
        if ( type == null ) {
            return null;
        }
        return type;
    }

    private String meterReadingEnteredByUserId(MeterReading meterReading) {
        if ( meterReading == null ) {
            return null;
        }
        User enteredByUser = meterReading.getEnteredByUser();
        if ( enteredByUser == null ) {
            return null;
        }
        String id = enteredByUser.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String meterReadingEnteredByUserName(MeterReading meterReading) {
        if ( meterReading == null ) {
            return null;
        }
        User enteredByUser = meterReading.getEnteredByUser();
        if ( enteredByUser == null ) {
            return null;
        }
        String name = enteredByUser.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
