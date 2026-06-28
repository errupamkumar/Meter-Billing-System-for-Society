package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.model.SocietyBranding;
import com.example.metermestrobackend.service.SocietyConfigService;
import com.example.metermestrobackend.tenancy.FeatureKey;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Per-society configuration API. Reads are available to any authenticated member of the society
 * (the frontend uses them to render navigation and theme); writes require a society/platform admin.
 * All data is tenant-scoped via {@code TenantContext}.
 */
@RestController
@RequestMapping("/api/society")
public class SocietyConfigController {

    private final SocietyConfigService societyConfigService;

    public SocietyConfigController(SocietyConfigService societyConfigService) {
        this.societyConfigService = societyConfigService;
    }

    /** Effective enabled-state for every feature/module for the caller's society. */
    @GetMapping("/features")
    public ResponseEntity<Map<FeatureKey, Boolean>> getFeatures() {
        return ResponseEntity.ok(societyConfigService.getEnabledFeatures());
    }

    /** Enable or disable a module for the caller's society. */
    @PutMapping("/features/{key}")
    @PreAuthorize("hasRole('ADMIN')") // SOCIETY_ADMIN and SUPER_ADMIN both carry ROLE_ADMIN
    public ResponseEntity<Map<FeatureKey, Boolean>> setFeature(@PathVariable("key") FeatureKey key,
                                                               @RequestParam("enabled") boolean enabled) {
        societyConfigService.setFeature(key, enabled);
        return ResponseEntity.ok(societyConfigService.getEnabledFeatures());
    }

    /** Branding for the caller's society (may be null if not configured). */
    @GetMapping("/branding")
    public ResponseEntity<SocietyBranding> getBranding() {
        return ResponseEntity.ok(societyConfigService.getBranding());
    }

    /** Create or update branding for the caller's society. */
    @PutMapping("/branding")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SocietyBranding> saveBranding(@RequestBody SocietyBranding branding) {
        return ResponseEntity.ok(societyConfigService.saveBranding(branding));
    }
}
