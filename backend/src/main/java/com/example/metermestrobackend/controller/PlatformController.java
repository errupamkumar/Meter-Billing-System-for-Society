package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.OnboardSocietyRequestDto;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.service.PlatformService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Platform administration API for onboarding and listing societies. Restricted to SUPER_ADMIN —
 * the only role that operates across tenants.
 */
@RestController
@RequestMapping("/api/platform")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class PlatformController {

    private final PlatformService platformService;

    public PlatformController(PlatformService platformService) {
        this.platformService = platformService;
    }

    @PostMapping("/societies")
    public ResponseEntity<Map<String, Object>> onboardSociety(@Valid @RequestBody OnboardSocietyRequestDto request) {
        HousingComplex complex = platformService.onboardSociety(request);
        return ResponseEntity.ok(Map.of(
                "societyId", complex.getId(),
                "societyName", complex.getName(),
                "adminEmail", request.getAdminEmail()
        ));
    }

    @GetMapping("/societies")
    public ResponseEntity<List<Map<String, Object>>> listSocieties() {
        List<Map<String, Object>> societies = platformService.listAllSocieties().stream()
                .map(c -> Map.<String, Object>of(
                        "id", c.getId(),
                        "name", c.getName(),
                        "state", c.getState() == null ? "" : c.getState()
                ))
                .collect(Collectors.toList());
        return ResponseEntity.ok(societies);
    }
}
