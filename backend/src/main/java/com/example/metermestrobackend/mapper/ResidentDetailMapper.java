package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.ResidentDetailDto;
import com.example.metermestrobackend.model.UnitResident;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", uses = {UserMapper.class}) // Use UserMapper for role/status conversion
public interface ResidentDetailMapper {

    @Mapping(target = "userId", source = "user.id")
    @Mapping(target = "name", source = "user.name")
    @Mapping(target = "email", source = "user.email")
    @Mapping(target = "role", source = "user.role", qualifiedByName = "roleToString") // Use qualified name from UserMapper
    @Mapping(target = "status", source = "user.status", qualifiedByName = "statusToString") // Use qualified name from UserMapper
    @Mapping(target = "unitId", source = "unit.id")
    @Mapping(target = "unitNumber", source = "unit.number")
    @Mapping(target = "areaSqFt", source = "unit.areaSqFt")
    @Mapping(target = "relationshipType", source = "relationshipType") // Map enum directly if string conversion needed, add qualified name
    @Mapping(target = "buildingId", source = "unit.building.id")
    @Mapping(target = "buildingName", source = "unit.building.name")
    @Mapping(target = "buildingType", source = "unit.building.type")
    @Mapping(target = "complexId", source = "unit.building.housingComplex.id")
    @Mapping(target = "complexName", source = "unit.building.housingComplex.name")
    @Mapping(target = "complexAddress", source = "unit.building.housingComplex.address")
    @Mapping(target = "complexState", source = "unit.building.housingComplex.state")
    @Mapping(target = "complexStateCode", source = "unit.building.housingComplex.stateCode")
    @Mapping(target = "companyId", source = "unit.building.housingComplex.realEstateCompany.id")
    @Mapping(target = "companyName", source = "unit.building.housingComplex.realEstateCompany.name")
    ResidentDetailDto toDto(UnitResident unitResident);

    // You might need a method to map List<UnitResident> if a user can have multiple units
    // List<ResidentDetailDto> toDto(List<UnitResident> unitResidents);
}
