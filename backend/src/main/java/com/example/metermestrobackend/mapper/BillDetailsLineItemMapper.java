package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.BillDetailsLineItemDto;
import com.example.metermestrobackend.model.BillDetailsLineItem;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface BillDetailsLineItemMapper {

    @Mapping(target = "billItemConfigId", source = "billItemConfig.id")
    BillDetailsLineItemDto toDto(BillDetailsLineItem item);

    List<BillDetailsLineItemDto> toDto(List<BillDetailsLineItem> items);

    @Mapping(target = "bill", ignore = true) // Handle relationship in service
    @Mapping(target = "billItemConfig", ignore = true) // Handle relationship in service
    BillDetailsLineItem toEntity(BillDetailsLineItemDto dto);
}
