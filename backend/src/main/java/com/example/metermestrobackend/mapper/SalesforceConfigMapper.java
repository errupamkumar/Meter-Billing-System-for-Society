package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.SalesforceConfigDto;
import com.example.metermestrobackend.model.SalesforceConfig;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;
import org.mapstruct.BeanMapping;

@Mapper(componentModel = "spring")
public interface SalesforceConfigMapper {

    SalesforceConfigDto toDto(SalesforceConfig entity);

    SalesforceConfig toEntity(SalesforceConfigDto dto);

    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    void updateEntityFromDto(SalesforceConfigDto dto, @MappingTarget SalesforceConfig entity);
}
