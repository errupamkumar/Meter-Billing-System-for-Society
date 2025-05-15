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
    date = "2025-05-13T15:25:44+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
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
        billItemConfigDto.setBuildingType( config.getBuildingType() );
        if ( config.getCalculationBasis() != null ) {
            billItemConfigDto.setCalculationBasis( config.getCalculationBasis().name() );
        }
        billItemConfigDto.setDescription( config.getDescription() );
        billItemConfigDto.setDisplayOrder( config.getDisplayOrder() );
        billItemConfigDto.setId( config.getId() );
        billItemConfigDto.setRate( config.getRate() );
        billItemConfigDto.setRateUnit( config.getRateUnit() );
        billItemConfigDto.setSacCode( config.getSacCode() );
        billItemConfigDto.setTaxable( config.isTaxable() );
        billItemConfigDto.setValidFrom( config.getValidFrom() );
        billItemConfigDto.setValidUntil( config.getValidUntil() );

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

        billItemConfig.setBuildingType( dto.getBuildingType() );
        if ( dto.getCalculationBasis() != null ) {
            billItemConfig.setCalculationBasis( Enum.valueOf( BillItemConfig.CalculationBasis.class, dto.getCalculationBasis() ) );
        }
        billItemConfig.setDescription( dto.getDescription() );
        billItemConfig.setDisplayOrder( dto.getDisplayOrder() );
        billItemConfig.setRate( dto.getRate() );
        billItemConfig.setRateUnit( dto.getRateUnit() );
        billItemConfig.setSacCode( dto.getSacCode() );
        billItemConfig.setTaxable( dto.isTaxable() );
        billItemConfig.setValidFrom( dto.getValidFrom() );
        billItemConfig.setValidUntil( dto.getValidUntil() );

        return billItemConfig;
    }

    @Override
    public void updateEntityFromDto(UpdateBillItemConfigDto dto, BillItemConfig entity) {
        if ( dto == null ) {
            return;
        }

        if ( dto.getBuildingType() != null ) {
            entity.setBuildingType( dto.getBuildingType() );
        }
        if ( dto.getCalculationBasis() != null ) {
            entity.setCalculationBasis( Enum.valueOf( BillItemConfig.CalculationBasis.class, dto.getCalculationBasis() ) );
        }
        if ( dto.getDescription() != null ) {
            entity.setDescription( dto.getDescription() );
        }
        if ( dto.getDisplayOrder() != null ) {
            entity.setDisplayOrder( dto.getDisplayOrder() );
        }
        if ( dto.getId() != null ) {
            entity.setId( dto.getId() );
        }
        if ( dto.getRate() != null ) {
            entity.setRate( dto.getRate() );
        }
        if ( dto.getRateUnit() != null ) {
            entity.setRateUnit( dto.getRateUnit() );
        }
        if ( dto.getSacCode() != null ) {
            entity.setSacCode( dto.getSacCode() );
        }
        entity.setTaxable( dto.isTaxable() );
        if ( dto.getValidFrom() != null ) {
            entity.setValidFrom( dto.getValidFrom() );
        }
        if ( dto.getValidUntil() != null ) {
            entity.setValidUntil( dto.getValidUntil() );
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
