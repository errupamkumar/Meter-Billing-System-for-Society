package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.MeterReadingDto;
import com.example.metermestrobackend.model.MeterReading;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring", uses = {MeterMapper.class}) // Use MeterMapper if needed for nested MeterDto
public interface MeterReadingMapper {

    @Mapping(target = "meterId", source = "meter.id")
    @Mapping(target = "meterLocationDescription", source = "meter.locationDescription")
    @Mapping(target = "meterType", source = "meter.type")
    @Mapping(target = "enteredByUserId", source = "enteredByUser.id")
    @Mapping(target = "enteredByUserName", source = "enteredByUser.name")
    @Mapping(target = "readingMonth", source = "readingMonth")
    @Mapping(target = "readingYear", source = "readingYear")
    MeterReadingDto toDto(MeterReading meterReading);

    List<MeterReadingDto> toDto(List<MeterReading> meterReadings);

    // Map DTO back to Entity (careful with relationships)
    @Mapping(target = "meter", ignore = true) // Handle relationships separately in service layer
    @Mapping(target = "enteredByUser", ignore = true)
    @Mapping(target = "readingMonth", ignore = true) // Should be updated internally
    @Mapping(target = "readingYear", ignore = true) // Should be updated internally
    MeterReading toEntity(MeterReadingDto dto);
}
