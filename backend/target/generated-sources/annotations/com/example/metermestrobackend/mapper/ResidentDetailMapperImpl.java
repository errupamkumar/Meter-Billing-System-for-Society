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
    date = "2025-05-13T15:25:41+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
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
        if ( unitResident == null ) {
            return null;
        }
        User user = unitResident.getUser();
        if ( user == null ) {
            return null;
        }
        String id = user.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String unitResidentUserName(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
        User user = unitResident.getUser();
        if ( user == null ) {
            return null;
        }
        String name = user.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String unitResidentUserEmail(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
        User user = unitResident.getUser();
        if ( user == null ) {
            return null;
        }
        String email = user.getEmail();
        if ( email == null ) {
            return null;
        }
        return email;
    }

    private User.Role unitResidentUserRole(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
        User user = unitResident.getUser();
        if ( user == null ) {
            return null;
        }
        User.Role role = user.getRole();
        if ( role == null ) {
            return null;
        }
        return role;
    }

    private User.Status unitResidentUserStatus(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
        User user = unitResident.getUser();
        if ( user == null ) {
            return null;
        }
        User.Status status = user.getStatus();
        if ( status == null ) {
            return null;
        }
        return status;
    }

    private String unitResidentUnitId(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
        Unit unit = unitResident.getUnit();
        if ( unit == null ) {
            return null;
        }
        String id = unit.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String unitResidentUnitNumber(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
        Unit unit = unitResident.getUnit();
        if ( unit == null ) {
            return null;
        }
        String number = unit.getNumber();
        if ( number == null ) {
            return null;
        }
        return number;
    }

    private BigDecimal unitResidentUnitAreaSqFt(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
        Unit unit = unitResident.getUnit();
        if ( unit == null ) {
            return null;
        }
        BigDecimal areaSqFt = unit.getAreaSqFt();
        if ( areaSqFt == null ) {
            return null;
        }
        return areaSqFt;
    }

    private String unitResidentUnitBuildingId(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
        Unit unit = unitResident.getUnit();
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

    private String unitResidentUnitBuildingName(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
        Unit unit = unitResident.getUnit();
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

    private String unitResidentUnitBuildingType(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
        Unit unit = unitResident.getUnit();
        if ( unit == null ) {
            return null;
        }
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        String type = building.getType();
        if ( type == null ) {
            return null;
        }
        return type;
    }

    private String unitResidentUnitBuildingHousingComplexId(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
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
        String id = housingComplex.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String unitResidentUnitBuildingHousingComplexName(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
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
        String name = housingComplex.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String unitResidentUnitBuildingHousingComplexAddress(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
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
        String address = housingComplex.getAddress();
        if ( address == null ) {
            return null;
        }
        return address;
    }

    private String unitResidentUnitBuildingHousingComplexState(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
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
        String state = housingComplex.getState();
        if ( state == null ) {
            return null;
        }
        return state;
    }

    private String unitResidentUnitBuildingHousingComplexStateCode(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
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
        String stateCode = housingComplex.getStateCode();
        if ( stateCode == null ) {
            return null;
        }
        return stateCode;
    }

    private String unitResidentUnitBuildingHousingComplexRealEstateCompanyId(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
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
        String id = realEstateCompany.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String unitResidentUnitBuildingHousingComplexRealEstateCompanyName(UnitResident unitResident) {
        if ( unitResident == null ) {
            return null;
        }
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
        String name = realEstateCompany.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
