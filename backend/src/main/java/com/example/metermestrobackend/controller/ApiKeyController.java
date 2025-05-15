
package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.ApiKeyDetailsDto;
import com.example.metermestrobackend.dto.CreateApiKeyRequestDto;
import com.example.metermestrobackend.dto.CreateApiKeyResponseDto;
import com.example.metermestrobackend.service.ApiKeyService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/api-keys") // Protected by ADMIN role
@PreAuthorize("hasRole('ADMIN')")
public class ApiKeyController {

    private static final Logger log = LoggerFactory.getLogger(ApiKeyController.class);

    @Autowired
    private ApiKeyService apiKeyService;

    @PostMapping
    public ResponseEntity<CreateApiKeyResponseDto> createApiKey(
            @Valid @RequestBody CreateApiKeyRequestDto requestDto,
            Authentication authentication) {
        String creatingUserEmail = authentication.getName(); // Get email of logged-in admin
        log.info("POST /api/admin/api-keys called by user: {}", creatingUserEmail);
        CreateApiKeyResponseDto response = apiKeyService.createApiKey(requestDto, creatingUserEmail);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<ApiKeyDetailsDto>> listApiKeys(Authentication authentication) {
        String userEmail = authentication.getName(); // Admin performing the list
        log.info("GET /api/admin/api-keys called by user: {}", userEmail);
        // In a multi-tenant system or if admins manage other users' keys,
        // this might take a userId parameter. For now, assume admin lists their own.
        // Or, if admin lists ALL keys, the service method needs to support that.
        // Let's assume for now an admin lists keys they created.
        List<ApiKeyDetailsDto> keys = apiKeyService.getApiKeysForUser(userEmail);
        return ResponseEntity.ok(keys);
    }

    @DeleteMapping("/{apiKeyId}")
    public ResponseEntity<Void> revokeApiKey(@PathVariable String apiKeyId, Authentication authentication) {
        String revokingUserEmail = authentication.getName();
        log.info("DELETE /api/admin/api-keys/{} called by user: {}", apiKeyId, revokingUserEmail);
        boolean revoked = apiKeyService.revokeApiKey(apiKeyId, revokingUserEmail);
        if (revoked) {
            return ResponseEntity.noContent().build();
        } else {
            return ResponseEntity.notFound().build();
        }
    }
}
