
package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.ApiKeyDetailsDto;
import com.example.metermestrobackend.model.ApiKey;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface ApiKeyMapper {

    @Mapping(target = "userId", source = "user.id")
    @Mapping(target = "userName", source = "user.name")
    ApiKeyDetailsDto toDto(ApiKey apiKey);

    List<ApiKeyDetailsDto> toDto(List<ApiKey> apiKeys);
}
