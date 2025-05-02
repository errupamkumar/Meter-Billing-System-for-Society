package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.BillDto;
import com.example.metermestrobackend.dto.BillDetailsLineItemDto;
import com.example.metermestrobackend.mapper.lookup.BuildingLookupMapper;
import com.example.metermestrobackend.mapper.lookup.ComplexLookupMapper;
import com.example.metermestrobackend.mapper.lookup.RealEstateCompanyLookupMapper;
import com.example.metermestrobackend.mapper.lookup.UnitLookupMapper;
import com.example.metermestrobackend.model.Bill;
import com.example.metermestrobackend.model.BillDetailsLineItem;
import com.example.metermestrobackend.model.UnitResident;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.AfterMapping;
import org.mapstruct.MappingTarget;

import java.util.List;

@Mapper(componentModel = "spring", uses = {
    BillDetailsLineItemMapper.class,
    MeterReadingMapper.class,
    UnitLookupMapper.class,
    BuildingLookupMapper.class,
    ComplexLookupMapper.class,
    RealEstateCompanyLookupMapper.class
})
public interface BillMapper {

    @Mapping(target = "unitId", source = "unit.id")
    @Mapping(target = "unitDetails", source = "unit") // Map Unit entity to UnitLookupDto
    @Mapping(target = "buildingDetails", source = "unit.building")
    @Mapping(target = "complexDetails", source = "unit.building.housingComplex")
    @Mapping(target = "companyDetails", source = "unit.building.housingComplex.realEstateCompany")
    @Mapping(target = "startReading", source = "startReading") // Map MeterReading entity to DTO
    @Mapping(target = "endReading", source = "endReading")     // Map MeterReading entity to DTO
    BillDto toDto(Bill bill);

    List<BillDto> toDto(List<Bill> bills);

     // If UnitLookupMapper doesn't handle resident name, add AfterMapping
     @AfterMapping
     default void addResidentNameToUnitDto(Bill bill, @MappingTarget BillDto dto) {
         if (dto.getUnitDetails() != null && bill.getUnit() != null && bill.getUnit().getUnitResidents() != null) {
             String residentName = bill.getUnit().getUnitResidents().stream()
                 .filter(ur -> ur.getRelationshipType() == UnitResident.RelationshipType.OWNER)
                 .findFirst()
                 .map(ur -> ur.getUser().getName())
                 .orElseGet(() -> bill.getUnit().getUnitResidents().isEmpty() ? "Vacant" : bill.getUnit().getUnitResidents().get(0).getUser().getName());
             dto.getUnitDetails().setResidentName(residentName);
         }
     }

    // DTO to Entity mapping (consider ignoring complex fields or using IDs)
    @Mapping(target = "unit", ignore = true) // Use unitId to fetch entity in service
    @Mapping(target = "details", ignore = true)
    @Mapping(target = "payments", ignore = true)
    @Mapping(target = "startReading", ignore = true)
    @Mapping(target = "endReading", ignore = true)
    Bill toEntity(BillDto dto);
}
