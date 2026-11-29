package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.BuildingLookupDto;
import com.example.metermestrobackend.model.Building;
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
