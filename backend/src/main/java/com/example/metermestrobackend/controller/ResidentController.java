package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.ResidentDetailDto;
import com.example.metermestrobackend.service.ResidentService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List; // Import List


@RestController
@RequestMapping("/api/residents")
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')") // Secure endpoints
public class ResidentController {

    private static final Logger log = LoggerFactory.getLogger(ResidentController.class);

    @Autowired
    private ResidentService residentService;

    @GetMapping("/{userId}")
    public ResponseEntity<ResidentDetailDto> getResidentDetails(@PathVariable String userId) {
        log.info("GET /api/residents/{} called", userId);
        return residentService.getResidentDetails(userId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> {
                    log.warn("Resident details not found for user ID: {}", userId);
                    return ResponseEntity.notFound().build();
                });
    }

    // Endpoint to get a list of all residents (for Admin Residents page)
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')") // Only Admin can get the full list
    public ResponseEntity<List<ResidentDetailDto>> getAllResidents() {
        log.info("GET /api/residents called");
        List<ResidentDetailDto> residents = residentService.getAllResidentDetails();
        log.info("Returning {} resident details", residents.size());
        return ResponseEntity.ok(residents);
    }

    // Add other resident-specific endpoints if needed
}
