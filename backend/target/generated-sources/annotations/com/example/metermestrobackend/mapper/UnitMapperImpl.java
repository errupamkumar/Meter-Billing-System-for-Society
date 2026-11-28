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
    date = "2026-11-28T22:44:14+0530",
    comments = "version: 1.6.3, compiler: javac, environment: Java 21.0.8 (Oracle Corporation)"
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
        unitDto.setId( unit.getId() );
        unitDto.setNumber( unit.getNumber() );
        unitDto.setAreaSqFt( unit.getAreaSqFt() );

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

        unit.setNumber( dto.getNumber() );
        unit.setAreaSqFt( dto.getAreaSqFt() );

        return unit;
    }

    @Override
    public void updateEntityFromDto(UpdateUnitDto dto, Unit entity) {
        if ( dto == null ) {
            return;
        }

        entity.setId( dto.getId() );
        entity.setNumber( dto.getNumber() );
        entity.setAreaSqFt( dto.getAreaSqFt() );
    }

    private String unitBuildingId(Unit unit) {
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        return building.getId();
    }

    private String unitBuildingName(Unit unit) {
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        return building.getName();
    }

    private String unitBuildingHousingComplexName(Unit unit) {
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        HousingComplex housingComplex = building.getHousingComplex();
        if ( housingComplex == null ) {
            return null;
        }
        return housingComplex.getName();
    }
}
