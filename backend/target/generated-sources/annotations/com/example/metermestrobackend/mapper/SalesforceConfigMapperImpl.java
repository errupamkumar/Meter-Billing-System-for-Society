package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.SalesforceConfigDto;
import com.example.metermestrobackend.model.SalesforceConfig;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-11-28T22:44:15+0530",
    comments = "version: 1.6.3, compiler: javac, environment: Java 21.0.8 (Oracle Corporation)"
)
@Component
public class SalesforceConfigMapperImpl implements SalesforceConfigMapper {

    @Override
    public SalesforceConfigDto toDto(SalesforceConfig entity) {
        if ( entity == null ) {
            return null;
        }

        SalesforceConfigDto salesforceConfigDto = new SalesforceConfigDto();

        salesforceConfigDto.setId( entity.getId() );
        salesforceConfigDto.setClientId( entity.getClientId() );
        salesforceConfigDto.setClientSecret( entity.getClientSecret() );
        salesforceConfigDto.setInstanceUrl( entity.getInstanceUrl() );
        salesforceConfigDto.setLastValidatedAt( entity.getLastValidatedAt() );

        return salesforceConfigDto;
    }

    @Override
    public SalesforceConfig toEntity(SalesforceConfigDto dto) {
        if ( dto == null ) {
            return null;
        }

        SalesforceConfig salesforceConfig = new SalesforceConfig();

        salesforceConfig.setId( dto.getId() );
        salesforceConfig.setClientId( dto.getClientId() );
        salesforceConfig.setClientSecret( dto.getClientSecret() );
        salesforceConfig.setInstanceUrl( dto.getInstanceUrl() );
        salesforceConfig.setLastValidatedAt( dto.getLastValidatedAt() );

        return salesforceConfig;
    }

    @Override
    public void updateEntityFromDto(SalesforceConfigDto dto, SalesforceConfig entity) {
        if ( dto == null ) {
            return;
        }

        if ( dto.getId() != null ) {
            entity.setId( dto.getId() );
        }
        if ( dto.getClientId() != null ) {
            entity.setClientId( dto.getClientId() );
        }
        if ( dto.getClientSecret() != null ) {
            entity.setClientSecret( dto.getClientSecret() );
        }
        if ( dto.getInstanceUrl() != null ) {
            entity.setInstanceUrl( dto.getInstanceUrl() );
        }
        if ( dto.getLastValidatedAt() != null ) {
            entity.setLastValidatedAt( dto.getLastValidatedAt() );
        }
    }
}
