package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.BuildingLookupDto;
import com.example.metermestrobackend.model.Building;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-06-28T16:24:55+0530",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Azul Systems, Inc.)"
)
@Component
public class BuildingLookupMapperImpl implements BuildingLookupMapper {

    @Override
    public BuildingLookupDto toDto(Building building) {
        if ( building == null ) {
            return null;
        }

        BuildingLookupDto buildingLookupDto = new BuildingLookupDto();

        buildingLookupDto.setId( building.getId() );
        buildingLookupDto.setName( building.getName() );
        buildingLookupDto.setType( building.getType() );

        return buildingLookupDto;
    }

    @Override
    public List<BuildingLookupDto> toDto(List<Building> buildings) {
        if ( buildings == null ) {
            return null;
        }

        List<BuildingLookupDto> list = new ArrayList<BuildingLookupDto>( buildings.size() );
        for ( Building building : buildings ) {
            list.add( toDto( building ) );
        }

        return list;
    }
}
