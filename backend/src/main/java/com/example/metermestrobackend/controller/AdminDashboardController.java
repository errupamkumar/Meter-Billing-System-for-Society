package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.AdminDashboardStatsDto;
import com.example.metermestrobackend.service.AdminDashboardService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/dashboard")
@PreAuthorize("hasRole('ADMIN')") // Ensure only admin can access
public class AdminDashboardController {

    private static final Logger log = LoggerFactory.getLogger(AdminDashboardController.class);

    @Autowired
    private AdminDashboardService adminDashboardService;

    @GetMapping("/stats")
    public ResponseEntity<AdminDashboardStatsDto> getDashboardStats() {
        log.info("GET /api/admin/dashboard/stats called");
        try {
            AdminDashboardStatsDto stats = adminDashboardService.getDashboardStats();
            log.info("Returning admin dashboard stats: {}", stats);
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            log.error("Error fetching admin dashboard stats", e);
            // Return a generic server error DTO or just status code
            return ResponseEntity.internalServerError().build();
        }
    }
}
