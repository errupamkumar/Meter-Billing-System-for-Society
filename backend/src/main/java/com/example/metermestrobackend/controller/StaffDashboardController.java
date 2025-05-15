package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.StaffDashboardStatsDto;
import com.example.metermestrobackend.service.StaffDashboardService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/staff/dashboard")
@PreAuthorize("hasRole('STAFF')") // Ensure only staff can access
public class StaffDashboardController {

    private static final Logger log = LoggerFactory.getLogger(StaffDashboardController.class);

    @Autowired
    private StaffDashboardService staffDashboardService;

    @GetMapping("/stats")
    public ResponseEntity<StaffDashboardStatsDto> getDashboardStats() {
        log.info("GET /api/staff/dashboard/stats called");
        try {
            StaffDashboardStatsDto stats = staffDashboardService.getDashboardStats();
            log.info("Returning staff dashboard stats: {}", stats);
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            log.error("Error fetching staff dashboard stats", e);
            // Return a generic server error DTO or just status code
            return ResponseEntity.internalServerError().build();
        }
    }
}
