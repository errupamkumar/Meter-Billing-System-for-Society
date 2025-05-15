package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.SalesforceConfigDto;
import com.example.metermestrobackend.mapper.SalesforceConfigMapper;
import com.example.metermestrobackend.model.SalesforceConfig;
import com.example.metermestrobackend.repository.SalesforceConfigRepository;
// import com.example.metermestrobackend.service.integration.SalesforceIntegrationService; // No longer directly needed here for test
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class SalesforceConfigService {

    private static final Logger log = LoggerFactory.getLogger(SalesforceConfigService.class);
    private static final String CONFIG_ID = "singleton";

    @Autowired
    private SalesforceConfigRepository salesforceConfigRepository;

    @Autowired
    private SalesforceConfigMapper salesforceConfigMapper;

    // Removed direct dependency on SalesforceIntegrationService for testConnection,
    // as that logic is now better suited in SalesforceIntegrationService or SalesforceConfigController

    @Transactional(readOnly = true)
    public Optional<SalesforceConfigDto> getSalesforceConfig() {
        log.debug("Fetching Salesforce configuration");
        return salesforceConfigRepository.findById(CONFIG_ID)
                .map(salesforceConfigMapper::toDto);
    }

    @Transactional
    public SalesforceConfigDto saveOrUpdateSalesforceConfig(SalesforceConfigDto dto) {
        log.info("Saving or updating Salesforce configuration");
        SalesforceConfig config = salesforceConfigRepository.findById(CONFIG_ID)
                .orElseGet(() -> {
                    log.info("No existing Salesforce configuration found, creating new one.");
                    SalesforceConfig newConfig = new SalesforceConfig();
                    newConfig.setId(CONFIG_ID); // Ensure ID is set for new entities
                    return newConfig;
                });

        salesforceConfigMapper.updateEntityFromDto(dto, config);
        // Ensure isEnabled is handled explicitly as Boolean from DTO might be null
        config.setEnabled(dto.getIsEnabled() != null ? dto.getIsEnabled() : false);
        // LastValidatedAt is updated by the testConnection logic in the controller/integrationService

        SalesforceConfig savedConfig = salesforceConfigRepository.save(config);
        log.info("Salesforce configuration saved/updated successfully.");
        return salesforceConfigMapper.toDto(savedConfig);
    }

    @Transactional
    public void deleteSalesforceConfig() {
        log.info("Attempting to delete Salesforce configuration");
        if (salesforceConfigRepository.existsById(CONFIG_ID)) {
            salesforceConfigRepository.deleteById(CONFIG_ID);
            log.info("Salesforce configuration deleted successfully.");
        } else {
            log.warn("Salesforce configuration not found, nothing to delete.");
        }
    }

    // testSalesforceConnection method is removed from here.
    // It's now handled by SalesforceIntegrationService and invoked by SalesforceConfigController.
    // This keeps SalesforceConfigService focused on CRUD for the config entity.
}
