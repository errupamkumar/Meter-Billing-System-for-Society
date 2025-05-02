package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.BillItemConfigDto;
import com.example.metermestrobackend.dto.CreateBillItemConfigDto;
import com.example.metermestrobackend.dto.UpdateBillItemConfigDto;
import com.example.metermestrobackend.model.BillItemConfig;
import org.mapstruct.*;

import java.util.List;

@Mapper(componentModel = "spring", uses = {HousingComplexMapper.class}) // Assuming HousingComplexMapper exists for lookup
public interface BillItemConfigMapper {

    @Mapping(target = "housingComplexId", source = "housingComplex.id")
    BillItemConfigDto toDto(BillItemConfig config);

    List<BillItemConfigDto> toDto(List<BillItemConfig> configs);

    // --- DTO to Entity Mappers ---

    // For Creation (ignores ID, handles complex link separately in service)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "housingComplex", ignore = true)
    BillItemConfig createDtoToEntity(CreateBillItemConfigDto dto);

    // For Update (uses ID from DTO, ignores complex link, nulls ignored)
    @Mapping(target = "housingComplex", ignore = true) // Handle relationship link in service
    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    void updateEntityFromDto(UpdateBillItemConfigDto dto, @MappingTarget BillItemConfig entity);

}
