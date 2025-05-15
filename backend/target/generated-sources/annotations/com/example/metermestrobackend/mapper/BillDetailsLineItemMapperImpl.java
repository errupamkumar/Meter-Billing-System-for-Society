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
    date = "2025-05-13T15:25:42+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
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
        billDetailsLineItemDto.setCalculationBasis( item.getCalculationBasis() );
        billDetailsLineItemDto.setDescription( item.getDescription() );
        billDetailsLineItemDto.setDisplayOrder( item.getDisplayOrder() );
        billDetailsLineItemDto.setId( item.getId() );
        billDetailsLineItemDto.setNonTaxableAmount( item.getNonTaxableAmount() );
        billDetailsLineItemDto.setQuantity( item.getQuantity() );
        billDetailsLineItemDto.setRate( item.getRate() );
        billDetailsLineItemDto.setRateUnit( item.getRateUnit() );
        billDetailsLineItemDto.setSacCode( item.getSacCode() );
        billDetailsLineItemDto.setTaxable( item.isTaxable() );
        billDetailsLineItemDto.setTaxableAmount( item.getTaxableAmount() );
        billDetailsLineItemDto.setTotal( item.getTotal() );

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

        billDetailsLineItem.setCalculationBasis( dto.getCalculationBasis() );
        billDetailsLineItem.setDescription( dto.getDescription() );
        billDetailsLineItem.setDisplayOrder( dto.getDisplayOrder() );
        billDetailsLineItem.setId( dto.getId() );
        billDetailsLineItem.setNonTaxableAmount( dto.getNonTaxableAmount() );
        billDetailsLineItem.setQuantity( dto.getQuantity() );
        billDetailsLineItem.setRate( dto.getRate() );
        billDetailsLineItem.setRateUnit( dto.getRateUnit() );
        billDetailsLineItem.setSacCode( dto.getSacCode() );
        billDetailsLineItem.setTaxable( dto.isTaxable() );
        billDetailsLineItem.setTaxableAmount( dto.getTaxableAmount() );
        billDetailsLineItem.setTotal( dto.getTotal() );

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
