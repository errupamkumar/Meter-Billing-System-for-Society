package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.CreateUnitDto;
import com.example.metermestrobackend.dto.UnitDto;
import com.example.metermestrobackend.dto.UpdateUnitDto;
import com.example.metermestrobackend.model.Unit;
import com.example.metermestrobackend.model.UnitResident;
import org.mapstruct.AfterMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import java.util.List;
import java.util.stream.Collectors;

@Mapper(componentModel = "spring")
public interface UnitMapper {

    @Mapping(target = "buildingId", source = "building.id")
    @Mapping(target = "buildingName", source = "building.name")
    @Mapping(target = "complexName", source = "building.housingComplex.name")
    @Mapping(target = "residents", ignore = true) // Handled in @AfterMapping
    UnitDto toDto(Unit unit);

    List<UnitDto> toDto(List<Unit> units);

    // --- Create DTO to Entity ---
    @Mapping(target = "id", ignore = true) // ID is generated
    @Mapping(target = "building", ignore = true) // Handled in service
    @Mapping(target = "unitResidents", ignore = true) // Handled separately
    @Mapping(target = "meters", ignore = true)
    Unit createDtoToEntity(CreateUnitDto dto);

    // --- Update DTO to Entity ---
    @Mapping(target = "building", ignore = true) // Building link updated in service
    @Mapping(target = "unitResidents", ignore = true) // Residents managed separately
    @Mapping(target = "meters", ignore = true)
    void updateEntityFromDto(UpdateUnitDto dto, @MappingTarget Unit entity);


    @AfterMapping
    default void mapResidentsToDto(Unit unit, @MappingTarget UnitDto dto) {
        if (unit.getUnitResidents() != null) {
            dto.setResidents(unit.getUnitResidents().stream().map(resident -> {
                UnitDto.ResidentInfoDto residentInfo = new UnitDto.ResidentInfoDto();
                residentInfo.setUserId(resident.getUser().getId());
                residentInfo.setName(resident.getUser().getName());
                residentInfo.setRelationshipType(resident.getRelationshipType() != null ? resident.getRelationshipType().name() : null);
                return residentInfo;
            }).collect(Collectors.toList()));
        }
    }
}
