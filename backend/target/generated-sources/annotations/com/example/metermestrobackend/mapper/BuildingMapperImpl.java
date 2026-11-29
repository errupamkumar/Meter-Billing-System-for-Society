package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.BuildingDto;
import com.example.metermestrobackend.model.Building;
import com.example.metermestrobackend.model.HousingComplex;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-11-29T15:28:22+0530",
    comments = "version: 1.6.3, compiler: javac, environment: Java 21.0.8 (Oracle Corporation)"
)
@Component
public class BuildingMapperImpl implements BuildingMapper {

    @Override
    public BuildingDto toDto(Building building) {
        if ( building == null ) {
            return null;
        }

        BuildingDto buildingDto = new BuildingDto();

        buildingDto.setHousingComplexId( buildingHousingComplexId( building ) );
        buildingDto.setHousingComplexName( buildingHousingComplexName( building ) );
        buildingDto.setMeterCapacityWatts( building.getMeterCapacityWatts() );
        buildingDto.setId( building.getId() );
        buildingDto.setName( building.getName() );
        buildingDto.setType( building.getType() );

        return buildingDto;
    }

    @Override
    public List<BuildingDto> toDto(List<Building> buildings) {
        if ( buildings == null ) {
            return null;
        }

        List<BuildingDto> list = new ArrayList<BuildingDto>( buildings.size() );
        for ( Building building : buildings ) {
            list.add( toDto( building ) );
        }

        return list;
    }

    @Override
    public Building toEntity(BuildingDto dto) {
        if ( dto == null ) {
            return null;
        }

        Building building = new Building();

        building.setMeterCapacityWatts( dto.getMeterCapacityWatts() );
        building.setId( dto.getId() );
        building.setName( dto.getName() );
        building.setType( dto.getType() );

        return building;
    }

    private String buildingHousingComplexId(Building building) {
        HousingComplex housingComplex = building.getHousingComplex();
        if ( housingComplex == null ) {
            return null;
        }
        return housingComplex.getId();
    }

    private String buildingHousingComplexName(Building building) {
        HousingComplex housingComplex = building.getHousingComplex();
        if ( housingComplex == null ) {
            return null;
        }
        return housingComplex.getName();
    }
}
