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
    date = "2026-11-29T15:28:21+0530",
    comments = "version: 1.6.3, compiler: javac, environment: Java 21.0.8 (Oracle Corporation)"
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

        unitLookupDto.setId( unit.getId() );
        unitLookupDto.setNumber( unit.getNumber() );
        unitLookupDto.setAreaSqFt( unit.getAreaSqFt() );

        return unitLookupDto;
    }

    private String unitWithResidentUnitId(LookupService.UnitWithResident unitWithResident) {
        Unit unit = unitWithResident.unit();
        if ( unit == null ) {
            return null;
        }
        return unit.getId();
    }

    private String unitWithResidentUnitNumber(LookupService.UnitWithResident unitWithResident) {
        Unit unit = unitWithResident.unit();
        if ( unit == null ) {
            return null;
        }
        return unit.getNumber();
    }

    private BigDecimal unitWithResidentUnitAreaSqFt(LookupService.UnitWithResident unitWithResident) {
        Unit unit = unitWithResident.unit();
        if ( unit == null ) {
            return null;
        }
        return unit.getAreaSqFt();
    }
}
