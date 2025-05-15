
package com.example.metermestrobackend.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/external") // Base path for API key secured endpoints
public class ExternalApiController {

    private static final Logger log = LoggerFactory.getLogger(ExternalApiController.class);

    @GetMapping("/data")
    @PreAuthorize("hasAuthority('SCOPE_READ:EXTERNAL_DATA')") // Example scope check
    public ResponseEntity<?> getExternalData() {
        log.info("GET /api/external/data called (API Key Auth)");
        // Business logic to fetch data accessible via API key
        Map<String, String> data = Map.of("message", "This is sensitive data accessed via API key", "timestamp", java.time.Instant.now().toString());
        return ResponseEntity.ok(data);
    }

    @GetMapping("/health")
    // No PreAuthorize, public within /api/external if securityMatcher allows.
    // However, apiKeyFilterChain will still try to authenticate.
    // If key is required for all /api/external, then this will also need a valid key (or adjust securityMatcher).
    // For now, let it be caught by the apiKeyAuthFilter; a key would be needed.
    public ResponseEntity<?> getExternalApiHealth() {
        log.info("GET /api/external/health called (API Key Auth)");
        return ResponseEntity.ok(Map.of("status", "External API is UP", "time", java.time.Instant.now().toString()));
    }
}
