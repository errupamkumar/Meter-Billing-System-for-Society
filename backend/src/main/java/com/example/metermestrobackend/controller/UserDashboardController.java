package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.UserDashboardDto;
import com.example.metermestrobackend.service.UserDashboardService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/user/dashboard")
public class UserDashboardController {

    private static final Logger log = LoggerFactory.getLogger(UserDashboardController.class);

    @Autowired
    private UserDashboardService userDashboardService;

    @GetMapping
    public ResponseEntity<UserDashboardDto> getDashboardData(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            log.warn("Unauthenticated access attempt to /api/user/dashboard");
            return ResponseEntity.status(401).build();
        }
        String userEmail = authentication.getName();
        log.info("GET /api/user/dashboard called by user: {}", userEmail);
        try {
            UserDashboardDto dashboardData = userDashboardService.getDashboardData(userEmail);
            log.info("Returning dashboard data for user {}: {}", userEmail, dashboardData);
            return ResponseEntity.ok(dashboardData);
        } catch (Exception e) {
            log.error("Error fetching dashboard data for user {}: {}", userEmail, e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }
}
