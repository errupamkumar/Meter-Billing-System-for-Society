package com.example.metermestrobackend.service.integration;

import com.example.metermestrobackend.dto.SalesforceConfigDto;
import com.example.metermestrobackend.service.SalesforceConfigService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class SalesforceIntegrationService extends BaseIntegrationService<SalesforceConfigDto, SalesforceIntegrationStrategy> {

    private static final Logger log = LoggerFactory.getLogger(SalesforceIntegrationService.class);
    private final SalesforceIntegrationFactory salesforceIntegrationFactory;
    private final SalesforceConfigService salesforceConfigService;

    @Autowired
    public SalesforceIntegrationService(SalesforceIntegrationFactory salesforceIntegrationFactory,
                                        SalesforceConfigService salesforceConfigService) {
        this.salesforceIntegrationFactory = salesforceIntegrationFactory;
        this.salesforceConfigService = salesforceConfigService;
    }

    @Override
    protected SalesforceIntegrationStrategy getIntegrationStrategy(SalesforceConfigDto config) {
        // The factory could potentially create different strategies based on config,
        // but for now, it returns the standard SalesforceIntegrationStrategy.
        return salesforceIntegrationFactory.createIntegrationStrategy();
    }

    @Override
    protected SalesforceConfigDto getConfig() {
        return salesforceConfigService.getSalesforceConfig().orElse(null);
    }

    @Override
    protected String getIntegrationName() {
        return "Salesforce";
    }

    // Specific method to test connection using a provided DTO (e.g., before saving)
    public boolean testConnectionWithProvidedConfig(SalesforceConfigDto configDto) {
        log.info("Testing Salesforce connection with provided DTO for client ID: {}", configDto.getClientId());
        return super.testConnection(configDto);
    }

    // Specific method to test connection using the saved/current config
    public boolean testConnectionWithSavedConfig() {
        SalesforceConfigDto savedConfig = getConfig();
        if (savedConfig == null) {
            log.warn("Salesforce connection test skipped: No saved configuration found.");
            return false;
        }
        log.info("Testing Salesforce connection with saved config for client ID: {}", savedConfig.getClientId());
        return super.testConnection(savedConfig);
    }

    // Public method to trigger synchronization using the saved config
    public void triggerSynchronization() {
        log.info("Triggering Salesforce synchronization process...");
        super.synchronize();
    }
}
