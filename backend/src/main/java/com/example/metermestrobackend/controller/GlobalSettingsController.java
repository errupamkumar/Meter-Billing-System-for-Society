package com.example.metermestrobackend.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import com.example.metermestrobackend.model.GlobalSettings;
import com.example.metermestrobackend.service.GlobalSettingsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings/global")
public class GlobalSettingsController {

    @Autowired
    private GlobalSettingsService globalSettingsService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<GlobalSettings> getGlobalSettings() {
        GlobalSettings settings = globalSettingsService.getGlobalSettings();
        return ResponseEntity.ok(settings);
    }

    @PutMapping
    @PreAuthorize("hasRole('ADMIN') or @perm.billing('BILLING_CONFIGURE')")
    public ResponseEntity<GlobalSettings> saveGlobalSettings(@RequestBody GlobalSettings settings) {
        GlobalSettings savedSettings = globalSettingsService.saveGlobalSettings(settings);
        return ResponseEntity.ok(savedSettings);
    }
}