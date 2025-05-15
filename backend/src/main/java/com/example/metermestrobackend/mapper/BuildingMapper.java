package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.BuildingDto;
import com.example.metermestrobackend.model.Building;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface BuildingMapper {

    @Mapping(target = "housingComplexId", source = "housingComplex.id")
    @Mapping(target = "housingComplexName", source = "housingComplex.name")
    @Mapping(target = "meterCapacityWatts", source = "meterCapacityWatts") // Added mapping
    BuildingDto toDto(Building building);

    List<BuildingDto> toDto(List<Building> buildings);

    // Add mapping from DTO to Entity for create/update, ignoring complex entity
    @Mapping(target = "housingComplex", ignore = true) // Handle linking in service
    @Mapping(target = "units", ignore = true) // Ignore collections
    @Mapping(target = "commonMeters", ignore = true) // Ignore collections
    @Mapping(target = "meterCapacityWatts", source = "meterCapacityWatts") // Added mapping
    Building toEntity(BuildingDto dto);
}
