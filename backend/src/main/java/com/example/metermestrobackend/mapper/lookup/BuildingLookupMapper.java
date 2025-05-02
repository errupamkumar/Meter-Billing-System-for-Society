package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.BuildingLookupDto;
import com.example.metermestrobackend.model.Building;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface BuildingLookupMapper {
    BuildingLookupDto toDto(Building building);
    List<BuildingLookupDto> toDto(List<Building> buildings);
}
