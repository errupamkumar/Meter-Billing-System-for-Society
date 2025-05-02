package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.UnitLookupDto;
import com.example.metermestrobackend.model.Unit;
import com.example.metermestrobackend.service.LookupService.UnitWithResident; // Import the wrapper
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface UnitLookupMapper {

    // Mapping from the wrapper class
    @Mapping(target = "id", source = "unit.id")
    @Mapping(target = "number", source = "unit.number")
    @Mapping(target = "areaSqFt", source = "unit.areaSqFt")
    @Mapping(target = "residentName", source = "residentName")
    UnitLookupDto toDto(UnitWithResident unitWithResident);

    List<UnitLookupDto> toDto(List<UnitWithResident> unitsWithResidents);

    // Mapping from Unit entity (residentName will be null) - Less useful for lookup
    @Mapping(target = "residentName", ignore = true)
    UnitLookupDto unitToDto(Unit unit);
}
