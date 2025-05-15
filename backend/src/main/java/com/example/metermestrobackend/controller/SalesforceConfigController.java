package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.SalesforceConfigDto;
import com.example.metermestrobackend.service.SalesforceConfigService;
import com.example.metermestrobackend.service.integration.SalesforceIntegrationService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/integrations/salesforce")
@PreAuthorize("hasRole('ADMIN')") // Secure all endpoints in this controller
public class SalesforceConfigController {

    private static final Logger log = LoggerFactory.getLogger(SalesforceConfigController.class);

    @Autowired
    private SalesforceConfigService salesforceConfigService;

    @Autowired
    private SalesforceIntegrationService salesforceIntegrationService;

    @GetMapping("/config")
    public ResponseEntity<SalesforceConfigDto> getSalesforceConfig() {
        log.info("GET /api/integrations/salesforce/config called");
        return salesforceConfigService.getSalesforceConfig()
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/config")
    public ResponseEntity<SalesforceConfigDto> saveOrUpdateSalesforceConfig(@Valid @RequestBody SalesforceConfigDto configDto) {
        log.info("POST /api/integrations/salesforce/config called with data: {}", configDto.getClientId()); // Log only non-sensitive part
        SalesforceConfigDto savedConfig = salesforceConfigService.saveOrUpdateSalesforceConfig(configDto);
        return new ResponseEntity<>(savedConfig, HttpStatus.OK); // Use OK for create or update
    }

    @DeleteMapping("/config")
    public ResponseEntity<Void> deleteSalesforceConfig() {
        log.info("DELETE /api/integrations/salesforce/config called");
        salesforceConfigService.deleteSalesforceConfig();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/test-connection")
    public ResponseEntity<?> testSalesforceConnection(@RequestBody(required = false) SalesforceConfigDto configDto) {
        log.info("POST /api/integrations/salesforce/test-connection called");
        boolean success;
        String testedConfigSource;

        if (configDto != null && configDto.getClientId() != null) {
            // Test with provided DTO (e.g., before saving)
            log.debug("Testing with provided Salesforce config DTO.");
            success = salesforceIntegrationService.testConnectionWithProvidedConfig(configDto);
            testedConfigSource = "provided configuration";
        } else {
            // Test with saved config
            log.debug("Testing with saved Salesforce config DTO.");
            success = salesforceIntegrationService.testConnectionWithSavedConfig();
            testedConfigSource = "saved configuration";
        }

        if (success) {
            // If testing saved config and it's successful, update lastValidatedAt
            if (configDto == null || configDto.getClientId() == null) {
                salesforceConfigService.getSalesforceConfig().ifPresent(saved -> {
                    saved.setLastValidatedAt(LocalDateTime.now());
                    salesforceConfigService.saveOrUpdateSalesforceConfig(saved); // Save updated timestamp
                });
            }
            return ResponseEntity.ok().body("Salesforce connection test successful with " + testedConfigSource + ".");
        } else {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Salesforce connection test failed with " + testedConfigSource + ". Please check credentials and URL.");
        }
    }

    @PostMapping("/sync")
    public ResponseEntity<?> triggerSalesforceSync() {
        log.info("POST /api/integrations/salesforce/sync called");
        try {
            salesforceIntegrationService.triggerSynchronization();
            return ResponseEntity.ok().body("Salesforce data synchronization process started (mock).");
        } catch (Exception e) {
            log.error("Error during Salesforce synchronization trigger: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Failed to start Salesforce synchronization: " + e.getMessage());
        }
    }
}
