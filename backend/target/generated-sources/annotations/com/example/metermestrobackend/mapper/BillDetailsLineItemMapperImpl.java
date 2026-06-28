package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.BillDetailsLineItemDto;
import com.example.metermestrobackend.model.BillDetailsLineItem;
import com.example.metermestrobackend.model.BillItemConfig;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-06-28T16:24:57+0530",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Azul Systems, Inc.)"
)
@Component
public class BillDetailsLineItemMapperImpl implements BillDetailsLineItemMapper {

    @Override
    public BillDetailsLineItemDto toDto(BillDetailsLineItem item) {
        if ( item == null ) {
            return null;
        }

        BillDetailsLineItemDto billDetailsLineItemDto = new BillDetailsLineItemDto();

        billDetailsLineItemDto.setBillItemConfigId( itemBillItemConfigId( item ) );
        billDetailsLineItemDto.setId( item.getId() );
        billDetailsLineItemDto.setDescription( item.getDescription() );
        billDetailsLineItemDto.setRate( item.getRate() );
        billDetailsLineItemDto.setRateUnit( item.getRateUnit() );
        billDetailsLineItemDto.setQuantity( item.getQuantity() );
        billDetailsLineItemDto.setCalculationBasis( item.getCalculationBasis() );
        billDetailsLineItemDto.setTaxable( item.isTaxable() );
        billDetailsLineItemDto.setTaxableAmount( item.getTaxableAmount() );
        billDetailsLineItemDto.setNonTaxableAmount( item.getNonTaxableAmount() );
        billDetailsLineItemDto.setTotal( item.getTotal() );
        billDetailsLineItemDto.setDisplayOrder( item.getDisplayOrder() );
        billDetailsLineItemDto.setSacCode( item.getSacCode() );

        return billDetailsLineItemDto;
    }

    @Override
    public List<BillDetailsLineItemDto> toDto(List<BillDetailsLineItem> items) {
        if ( items == null ) {
            return null;
        }

        List<BillDetailsLineItemDto> list = new ArrayList<BillDetailsLineItemDto>( items.size() );
        for ( BillDetailsLineItem billDetailsLineItem : items ) {
            list.add( toDto( billDetailsLineItem ) );
        }

        return list;
    }

    @Override
    public BillDetailsLineItem toEntity(BillDetailsLineItemDto dto) {
        if ( dto == null ) {
            return null;
        }

        BillDetailsLineItem billDetailsLineItem = new BillDetailsLineItem();

        billDetailsLineItem.setId( dto.getId() );
        billDetailsLineItem.setDescription( dto.getDescription() );
        billDetailsLineItem.setRate( dto.getRate() );
        billDetailsLineItem.setRateUnit( dto.getRateUnit() );
        billDetailsLineItem.setQuantity( dto.getQuantity() );
        billDetailsLineItem.setCalculationBasis( dto.getCalculationBasis() );
        billDetailsLineItem.setTaxable( dto.isTaxable() );
        billDetailsLineItem.setTaxableAmount( dto.getTaxableAmount() );
        billDetailsLineItem.setNonTaxableAmount( dto.getNonTaxableAmount() );
        billDetailsLineItem.setTotal( dto.getTotal() );
        billDetailsLineItem.setDisplayOrder( dto.getDisplayOrder() );
        billDetailsLineItem.setSacCode( dto.getSacCode() );

        return billDetailsLineItem;
    }

    private String itemBillItemConfigId(BillDetailsLineItem billDetailsLineItem) {
        if ( billDetailsLineItem == null ) {
            return null;
        }
        BillItemConfig billItemConfig = billDetailsLineItem.getBillItemConfig();
        if ( billItemConfig == null ) {
            return null;
        }
        String id = billItemConfig.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }
}
