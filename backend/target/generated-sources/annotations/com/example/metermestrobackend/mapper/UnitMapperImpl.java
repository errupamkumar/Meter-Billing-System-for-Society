package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.CreateUnitDto;
import com.example.metermestrobackend.dto.UnitDto;
import com.example.metermestrobackend.dto.UpdateUnitDto;
import com.example.metermestrobackend.model.Building;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.Unit;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2025-05-13T15:25:42+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
)
@Component
public class UnitMapperImpl implements UnitMapper {

    @Override
    public UnitDto toDto(Unit unit) {
        if ( unit == null ) {
            return null;
        }

        UnitDto unitDto = new UnitDto();

        unitDto.setBuildingId( unitBuildingId( unit ) );
        unitDto.setBuildingName( unitBuildingName( unit ) );
        unitDto.setComplexName( unitBuildingHousingComplexName( unit ) );
        unitDto.setAreaSqFt( unit.getAreaSqFt() );
        unitDto.setId( unit.getId() );
        unitDto.setNumber( unit.getNumber() );

        mapResidentsToDto( unit, unitDto );

        return unitDto;
    }

    @Override
    public List<UnitDto> toDto(List<Unit> units) {
        if ( units == null ) {
            return null;
        }

        List<UnitDto> list = new ArrayList<UnitDto>( units.size() );
        for ( Unit unit : units ) {
            list.add( toDto( unit ) );
        }

        return list;
    }

    @Override
    public Unit createDtoToEntity(CreateUnitDto dto) {
        if ( dto == null ) {
            return null;
        }

        Unit unit = new Unit();

        unit.setAreaSqFt( dto.getAreaSqFt() );
        unit.setNumber( dto.getNumber() );

        return unit;
    }

    @Override
    public void updateEntityFromDto(UpdateUnitDto dto, Unit entity) {
        if ( dto == null ) {
            return;
        }

        entity.setAreaSqFt( dto.getAreaSqFt() );
        entity.setId( dto.getId() );
        entity.setNumber( dto.getNumber() );
    }

    private String unitBuildingId(Unit unit) {
        if ( unit == null ) {
            return null;
        }
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        String id = building.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String unitBuildingName(Unit unit) {
        if ( unit == null ) {
            return null;
        }
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        String name = building.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String unitBuildingHousingComplexName(Unit unit) {
        if ( unit == null ) {
            return null;
        }
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        HousingComplex housingComplex = building.getHousingComplex();
        if ( housingComplex == null ) {
            return null;
        }
        String name = housingComplex.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
