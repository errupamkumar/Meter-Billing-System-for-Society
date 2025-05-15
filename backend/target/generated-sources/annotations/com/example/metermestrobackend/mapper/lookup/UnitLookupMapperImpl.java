package com.example.metermestrobackend.mapper.lookup;

import com.example.metermestrobackend.dto.lookup.UnitLookupDto;
import com.example.metermestrobackend.model.Unit;
import com.example.metermestrobackend.service.LookupService;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2025-05-13T15:25:41+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
)
@Component
public class UnitLookupMapperImpl implements UnitLookupMapper {

    @Override
    public UnitLookupDto toDto(LookupService.UnitWithResident unitWithResident) {
        if ( unitWithResident == null ) {
            return null;
        }

        UnitLookupDto unitLookupDto = new UnitLookupDto();

        unitLookupDto.setId( unitWithResidentUnitId( unitWithResident ) );
        unitLookupDto.setNumber( unitWithResidentUnitNumber( unitWithResident ) );
        unitLookupDto.setAreaSqFt( unitWithResidentUnitAreaSqFt( unitWithResident ) );
        unitLookupDto.setResidentName( unitWithResident.residentName() );

        return unitLookupDto;
    }

    @Override
    public List<UnitLookupDto> toDto(List<LookupService.UnitWithResident> unitsWithResidents) {
        if ( unitsWithResidents == null ) {
            return null;
        }

        List<UnitLookupDto> list = new ArrayList<UnitLookupDto>( unitsWithResidents.size() );
        for ( LookupService.UnitWithResident unitWithResident : unitsWithResidents ) {
            list.add( toDto( unitWithResident ) );
        }

        return list;
    }

    @Override
    public UnitLookupDto unitToDto(Unit unit) {
        if ( unit == null ) {
            return null;
        }

        UnitLookupDto unitLookupDto = new UnitLookupDto();

        unitLookupDto.setAreaSqFt( unit.getAreaSqFt() );
        unitLookupDto.setId( unit.getId() );
        unitLookupDto.setNumber( unit.getNumber() );

        return unitLookupDto;
    }

    private String unitWithResidentUnitId(LookupService.UnitWithResident unitWithResident) {
        if ( unitWithResident == null ) {
            return null;
        }
        Unit unit = unitWithResident.unit();
        if ( unit == null ) {
            return null;
        }
        String id = unit.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String unitWithResidentUnitNumber(LookupService.UnitWithResident unitWithResident) {
        if ( unitWithResident == null ) {
            return null;
        }
        Unit unit = unitWithResident.unit();
        if ( unit == null ) {
            return null;
        }
        String number = unit.getNumber();
        if ( number == null ) {
            return null;
        }
        return number;
    }

    private BigDecimal unitWithResidentUnitAreaSqFt(LookupService.UnitWithResident unitWithResident) {
        if ( unitWithResident == null ) {
            return null;
        }
        Unit unit = unitWithResident.unit();
        if ( unit == null ) {
            return null;
        }
        BigDecimal areaSqFt = unit.getAreaSqFt();
        if ( areaSqFt == null ) {
            return null;
        }
        return areaSqFt;
    }
}
