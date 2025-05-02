package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.MeterDto;
import com.example.metermestrobackend.model.Meter;
import com.example.metermestrobackend.model.Unit;
import com.example.metermestrobackend.model.Building;
import com.example.metermestrobackend.model.HousingComplex;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Named;

import java.util.List;

@Mapper(componentModel = "spring")
public interface MeterMapper {

    @Mapping(target = "ownerId", expression = "java(mapOwnerId(meter))")
    @Mapping(target = "buildingId", source = "building.id")
    @Mapping(target = "complexId", source = "complex.id")
    @Mapping(target = "unitNumber", source = "unit.number")
    @Mapping(target = "buildingName", source = "building.name")
    @Mapping(target = "complexName", source = "complex.name")
    @Mapping(target = "lastReadingMonth", source = "lastReadingMonth")
    @Mapping(target = "lastReadingYear", source = "lastReadingYear")
    MeterDto toDto(Meter meter);

    List<MeterDto> toDto(List<Meter> meters);

    // Custom logic to determine ownerId based on type
    @Named("mapOwnerId")
    default String mapOwnerId(Meter meter) {
        if (meter == null) return null;
        switch (meter.getType()) {
            case UNIT:
                return meter.getUnit() != null ? meter.getUnit().getId() : null;
            case BUILDING_COMMON:
                return meter.getBuilding() != null ? meter.getBuilding().getId() : null;
            case COMPLEX_COMMON:
                return meter.getComplex() != null ? meter.getComplex().getId() : null;
            default:
                return null;
        }
    }

    // Map DTO back to Entity (careful with relationships)
    @Mapping(target = "unit", ignore = true) // Handle relationships separately in service layer
    @Mapping(target = "building", ignore = true)
    @Mapping(target = "complex", ignore = true)
    @Mapping(target = "meterReadings", ignore = true)
    @Mapping(target = "lastReadingMonth", ignore = true) // Should be updated internally
    @Mapping(target = "lastReadingYear", ignore = true) // Should be updated internally
    Meter toEntity(MeterDto dto);
}
