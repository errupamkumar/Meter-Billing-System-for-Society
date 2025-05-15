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
    date = "2025-05-13T15:25:43+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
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
        apiKeyDetailsDto.setActive( apiKey.isActive() );
        apiKeyDetailsDto.setCreatedAt( apiKey.getCreatedAt() );
        apiKeyDetailsDto.setExpiresAt( apiKey.getExpiresAt() );
        apiKeyDetailsDto.setId( apiKey.getId() );
        apiKeyDetailsDto.setKeyPrefix( apiKey.getKeyPrefix() );
        apiKeyDetailsDto.setLastUsedAt( apiKey.getLastUsedAt() );
        apiKeyDetailsDto.setName( apiKey.getName() );
        List<String> list = apiKey.getScopes();
        if ( list != null ) {
            apiKeyDetailsDto.setScopes( new ArrayList<String>( list ) );
        }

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
        if ( apiKey == null ) {
            return null;
        }
        User user = apiKey.getUser();
        if ( user == null ) {
            return null;
        }
        String id = user.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String apiKeyUserName(ApiKey apiKey) {
        if ( apiKey == null ) {
            return null;
        }
        User user = apiKey.getUser();
        if ( user == null ) {
            return null;
        }
        String name = user.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
