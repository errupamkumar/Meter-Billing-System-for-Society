package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.ApiKeyDetailsDto;
import com.example.metermestrobackend.model.ApiKey;
import com.example.metermestrobackend.model.User;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-11-29T15:28:21+0530",
    comments = "version: 1.6.3, compiler: javac, environment: Java 21.0.8 (Oracle Corporation)"
)
@Component
public class ApiKeyMapperImpl implements ApiKeyMapper {

    @Override
    public ApiKeyDetailsDto toDto(ApiKey apiKey) {
        if ( apiKey == null ) {
            return null;
        }

        ApiKeyDetailsDto apiKeyDetailsDto = new ApiKeyDetailsDto();

        apiKeyDetailsDto.setUserId( apiKeyUserId( apiKey ) );
        apiKeyDetailsDto.setUserName( apiKeyUserName( apiKey ) );
        apiKeyDetailsDto.setId( apiKey.getId() );
        apiKeyDetailsDto.setName( apiKey.getName() );
        apiKeyDetailsDto.setKeyPrefix( apiKey.getKeyPrefix() );
        List<String> list = apiKey.getScopes();
        if ( list != null ) {
            apiKeyDetailsDto.setScopes( new ArrayList<String>( list ) );
        }
        apiKeyDetailsDto.setCreatedAt( apiKey.getCreatedAt() );
        apiKeyDetailsDto.setLastUsedAt( apiKey.getLastUsedAt() );
        apiKeyDetailsDto.setExpiresAt( apiKey.getExpiresAt() );
        apiKeyDetailsDto.setActive( apiKey.isActive() );

        return apiKeyDetailsDto;
    }

    @Override
    public List<ApiKeyDetailsDto> toDto(List<ApiKey> apiKeys) {
        if ( apiKeys == null ) {
            return null;
        }

        List<ApiKeyDetailsDto> list = new ArrayList<ApiKeyDetailsDto>( apiKeys.size() );
        for ( ApiKey apiKey : apiKeys ) {
            list.add( toDto( apiKey ) );
        }

        return list;
    }

    private String apiKeyUserId(ApiKey apiKey) {
        User user = apiKey.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getId();
    }

    private String apiKeyUserName(ApiKey apiKey) {
        User user = apiKey.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getName();
    }
}
