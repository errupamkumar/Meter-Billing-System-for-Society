package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.ResidentDetailDto;
import com.example.metermestrobackend.model.Building;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.model.Unit;
import com.example.metermestrobackend.model.UnitResident;
import com.example.metermestrobackend.model.User;
import java.math.BigDecimal;
import javax.annotation.processing.Generated;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-11-28T22:44:14+0530",
    comments = "version: 1.6.3, compiler: javac, environment: Java 21.0.8 (Oracle Corporation)"
)
@Component
public class ResidentDetailMapperImpl implements ResidentDetailMapper {

    @Autowired
    private UserMapper userMapper;

    @Override
    public ResidentDetailDto toDto(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }

        ResidentDetailDto residentDetailDto = new ResidentDetailDto();

        residentDetailDto.setUserId( unitResidentUserId( unitResident ) );
        residentDetailDto.setName( unitResidentUserName( unitResident ) );
        residentDetailDto.setEmail( unitResidentUserEmail( unitResident ) );
        residentDetailDto.setRole( userMapper.roleToString( unitResidentUserRole( unitResident ) ) );
        residentDetailDto.setStatus( userMapper.statusToString( unitResidentUserStatus( unitResident ) ) );
        residentDetailDto.setUnitId( unitResidentUnitId( unitResident ) );
        residentDetailDto.setUnitNumber( unitResidentUnitNumber( unitResident ) );
        residentDetailDto.setAreaSqFt( unitResidentUnitAreaSqFt( unitResident ) );
        if ( unitResident.getRelationshipType() != null ) {
            residentDetailDto.setRelationshipType( unitResident.getRelationshipType().name() );
        }
        residentDetailDto.setBuildingId( unitResidentUnitBuildingId( unitResident ) );
        residentDetailDto.setBuildingName( unitResidentUnitBuildingName( unitResident ) );
        residentDetailDto.setBuildingType( unitResidentUnitBuildingType( unitResident ) );
        residentDetailDto.setComplexId( unitResidentUnitBuildingHousingComplexId( unitResident ) );
        residentDetailDto.setComplexName( unitResidentUnitBuildingHousingComplexName( unitResident ) );
        residentDetailDto.setComplexAddress( unitResidentUnitBuildingHousingComplexAddress( unitResident ) );
        residentDetailDto.setComplexState( unitResidentUnitBuildingHousingComplexState( unitResident ) );
        residentDetailDto.setComplexStateCode( unitResidentUnitBuildingHousingComplexStateCode( unitResident ) );
        residentDetailDto.setCompanyId( unitResidentUnitBuildingHousingComplexRealEstateCompanyId( unitResident ) );
        residentDetailDto.setCompanyName( unitResidentUnitBuildingHousingComplexRealEstateCompanyName( unitResident ) );

        return residentDetailDto;
    }

    private String unitResidentUserId(UnitResident unitResident) {
        User user = unitResident.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getId();
    }

    private String unitResidentUserName(UnitResident unitResident) {
        User user = unitResident.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getName();
    }

    private String unitResidentUserEmail(UnitResident unitResident) {
        User user = unitResident.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getEmail();
    }

    private User.Role unitResidentUserRole(UnitResident unitResident) {
        User user = unitResident.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getRole();
    }

    private User.Status unitResidentUserStatus(UnitResident unitResident) {
        User user = unitResident.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getStatus();
    }

    private String unitResidentUnitId(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
        if ( unit == null ) {
            return null;
        }
        return unit.getId();
    }

    private String unitResidentUnitNumber(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
        if ( unit == null ) {
            return null;
        }
        return unit.getNumber();
    }

    private BigDecimal unitResidentUnitAreaSqFt(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
        if ( unit == null ) {
            return null;
        }
        return unit.getAreaSqFt();
    }

    private String unitResidentUnitBuildingId(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
        if ( unit == null ) {
            return null;
        }
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        return building.getId();
    }

    private String unitResidentUnitBuildingName(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
        if ( unit == null ) {
            return null;
        }
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        return building.getName();
    }

    private String unitResidentUnitBuildingType(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
        if ( unit == null ) {
            return null;
        }
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        return building.getType();
    }

    private String unitResidentUnitBuildingHousingComplexId(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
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
        return housingComplex.getId();
    }

    private String unitResidentUnitBuildingHousingComplexName(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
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
        return housingComplex.getName();
    }

    private String unitResidentUnitBuildingHousingComplexAddress(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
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
        return housingComplex.getAddress();
    }

    private String unitResidentUnitBuildingHousingComplexState(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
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
        return housingComplex.getState();
    }

    private String unitResidentUnitBuildingHousingComplexStateCode(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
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
        return housingComplex.getStateCode();
    }

    private String unitResidentUnitBuildingHousingComplexRealEstateCompanyId(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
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
        RealEstateCompany realEstateCompany = housingComplex.getRealEstateCompany();
        if ( realEstateCompany == null ) {
            return null;
        }
        return realEstateCompany.getId();
    }

    private String unitResidentUnitBuildingHousingComplexRealEstateCompanyName(UnitResident unitResident) {
        Unit unit = unitResident.getUnit();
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
        RealEstateCompany realEstateCompany = housingComplex.getRealEstateCompany();
        if ( realEstateCompany == null ) {
            return null;
        }
        return realEstateCompany.getName();
    }
}
