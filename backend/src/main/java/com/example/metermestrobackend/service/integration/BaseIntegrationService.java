package com.example.metermestrobackend.service.integration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Collections;
import java.util.List;

/**
 * Abstract base class for integration services, providing a template for synchronization.
 * @param <C> The specific IntegrationConfigDto type (e.g., SalesforceConfigDto).
 * @param <S> The specific IntegrationStrategy type (e.g., SalesforceIntegrationStrategy).
 */
public abstract class BaseIntegrationService<C extends IntegrationConfigDto, S extends IntegrationStrategy<C>> {

    private static final Logger log = LoggerFactory.getLogger(BaseIntegrationService.class);

    /**
     * Synchronizes data with the third-party service using the configured strategy.
     * This method orchestrates the authentication, data fetching, and data syncing steps.
     */
    public void synchronize() {
        C config = getConfig();
        if (config == null || !Boolean.TRUE.equals(config.getIsEnabled())) {
            log.warn("Synchronization skipped for {}: configuration not found or not enabled.", getIntegrationName());
            return;
        }

        S strategy = getIntegrationStrategy(config);
        log.info("Starting synchronization for {}.", getIntegrationName());

        try {
            if (!strategy.authenticate(config)) {
                log.error("Authentication failed for {}. Synchronization aborted.", getIntegrationName());
                return;
            }

            List<Object> dataToSync = strategy.fetchData(config); // Or data from our system to push
            if (dataToSync == null || dataToSync.isEmpty()) {
                log.info("No data to synchronize for {}.", getIntegrationName());
            } else {
                strategy.syncData(dataToSync, config);
            }
            log.info("Synchronization successful for {}.", getIntegrationName());
        } catch (Exception e) {
            log.error("Error during synchronization for {}: {}", getIntegrationName(), e.getMessage(), e);
            // Optionally, rethrow as a custom integration exception
        }
    }

    /**
     * Tests the connection to the third-party service.
     * Typically, this involves attempting to authenticate.
     * @param config The configuration to use for testing.
     * @return true if the connection test (authentication) is successful, false otherwise.
     */
    public boolean testConnection(C config) {
        if (config == null) {
            log.warn("Connection test skipped for {}: configuration is null.", getIntegrationName());
            return false;
        }
        S strategy = getIntegrationStrategy(config);
        try {
            return strategy.authenticate(config);
        } catch (Exception e) {
            log.error("Connection test failed for {} with config [{}]: {}", getIntegrationName(), config.getId(), e.getMessage(), e);
            return false;
        }
    }

    /**
     * Retrieves the specific integration strategy.
     * @param config The configuration DTO.
     * @return The integration strategy instance.
     */
    protected abstract S getIntegrationStrategy(C config);

    /**
     * Retrieves the configuration for this specific integration.
     * @return The configuration DTO, or null if not found.
     */
    protected abstract C getConfig();

    /**
     * Gets the name of the integration (e.g., "Salesforce", "HubSpot").
     * @return The name of the integration.
     */
    protected abstract String getIntegrationName();
}
