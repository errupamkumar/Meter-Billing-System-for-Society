package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.BillItemConfigDto;
import com.example.metermestrobackend.dto.CreateBillItemConfigDto;
import com.example.metermestrobackend.dto.UpdateBillItemConfigDto;
import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.HousingComplex;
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
public class BillItemConfigMapperImpl implements BillItemConfigMapper {

    @Override
    public BillItemConfigDto toDto(BillItemConfig config) {
        if ( config == null ) {
            return null;
        }

        BillItemConfigDto billItemConfigDto = new BillItemConfigDto();

        billItemConfigDto.setHousingComplexId( configHousingComplexId( config ) );
        billItemConfigDto.setId( config.getId() );
        billItemConfigDto.setDescription( config.getDescription() );
        billItemConfigDto.setBuildingType( config.getBuildingType() );
        billItemConfigDto.setRate( config.getRate() );
        billItemConfigDto.setRateUnit( config.getRateUnit() );
        if ( config.getCalculationBasis() != null ) {
            billItemConfigDto.setCalculationBasis( config.getCalculationBasis().name() );
        }
        billItemConfigDto.setTaxable( config.isTaxable() );
        billItemConfigDto.setValidFrom( config.getValidFrom() );
        billItemConfigDto.setValidUntil( config.getValidUntil() );
        billItemConfigDto.setDisplayOrder( config.getDisplayOrder() );
        billItemConfigDto.setSacCode( config.getSacCode() );

        return billItemConfigDto;
    }

    @Override
    public List<BillItemConfigDto> toDto(List<BillItemConfig> configs) {
        if ( configs == null ) {
            return null;
        }

        List<BillItemConfigDto> list = new ArrayList<BillItemConfigDto>( configs.size() );
        for ( BillItemConfig billItemConfig : configs ) {
            list.add( toDto( billItemConfig ) );
        }

        return list;
    }

    @Override
    public BillItemConfig createDtoToEntity(CreateBillItemConfigDto dto) {
        if ( dto == null ) {
            return null;
        }

        BillItemConfig billItemConfig = new BillItemConfig();

        billItemConfig.setDescription( dto.getDescription() );
        billItemConfig.setBuildingType( dto.getBuildingType() );
        billItemConfig.setRate( dto.getRate() );
        billItemConfig.setRateUnit( dto.getRateUnit() );
        if ( dto.getCalculationBasis() != null ) {
            billItemConfig.setCalculationBasis( Enum.valueOf( BillItemConfig.CalculationBasis.class, dto.getCalculationBasis() ) );
        }
        billItemConfig.setTaxable( dto.isTaxable() );
        billItemConfig.setValidFrom( dto.getValidFrom() );
        billItemConfig.setValidUntil( dto.getValidUntil() );
        billItemConfig.setDisplayOrder( dto.getDisplayOrder() );
        billItemConfig.setSacCode( dto.getSacCode() );

        return billItemConfig;
    }

    @Override
    public void updateEntityFromDto(UpdateBillItemConfigDto dto, BillItemConfig entity) {
        if ( dto == null ) {
            return;
        }

        if ( dto.getId() != null ) {
            entity.setId( dto.getId() );
        }
        if ( dto.getDescription() != null ) {
            entity.setDescription( dto.getDescription() );
        }
        if ( dto.getBuildingType() != null ) {
            entity.setBuildingType( dto.getBuildingType() );
        }
        if ( dto.getRate() != null ) {
            entity.setRate( dto.getRate() );
        }
        if ( dto.getRateUnit() != null ) {
            entity.setRateUnit( dto.getRateUnit() );
        }
        if ( dto.getCalculationBasis() != null ) {
            entity.setCalculationBasis( Enum.valueOf( BillItemConfig.CalculationBasis.class, dto.getCalculationBasis() ) );
        }
        entity.setTaxable( dto.isTaxable() );
        if ( dto.getValidFrom() != null ) {
            entity.setValidFrom( dto.getValidFrom() );
        }
        if ( dto.getValidUntil() != null ) {
            entity.setValidUntil( dto.getValidUntil() );
        }
        if ( dto.getDisplayOrder() != null ) {
            entity.setDisplayOrder( dto.getDisplayOrder() );
        }
        if ( dto.getSacCode() != null ) {
            entity.setSacCode( dto.getSacCode() );
        }
    }

    private String configHousingComplexId(BillItemConfig billItemConfig) {
        if ( billItemConfig == null ) {
            return null;
        }
        HousingComplex housingComplex = billItemConfig.getHousingComplex();
        if ( housingComplex == null ) {
            return null;
        }
        String id = housingComplex.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }
}
