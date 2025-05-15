package com.example.metermestrobackend.service.integration;

/**
 * Marker interface for DTOs that hold configuration for third-party integrations.
 */
public interface IntegrationConfigDto {
    String getId(); // Unique identifier for the configuration
    Boolean getIsEnabled(); // Whether the integration is active
}
