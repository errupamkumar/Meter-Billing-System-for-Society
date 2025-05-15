package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.AdminDashboardStatsDto;
import com.example.metermestrobackend.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@Service
public class AdminDashboardService {

    private static final Logger log = LoggerFactory.getLogger(AdminDashboardService.class);

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private UnitRepository unitRepository;
    @Autowired
    private BuildingRepository buildingRepository;
    @Autowired
    private HousingComplexRepository housingComplexRepository;
    @Autowired
    private MeterRepository meterRepository;
    @Autowired
    private MeterReadingRepository meterReadingRepository;

    public AdminDashboardStatsDto getDashboardStats() {
        log.debug("Calculating admin dashboard stats...");

        long totalUsers = userRepository.count();
        long totalUnits = unitRepository.count();
        long totalBuildings = buildingRepository.count();
        long totalComplexes = housingComplexRepository.count();

        // Placeholder for meters with recent readings (e.g., read in last 30 days)
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minus(30, ChronoUnit.DAYS);
        // Note: This is a simplified count of *readings* in the last 30 days,
        // not unique *meters* read in the last 30 days. A more complex query would be needed for that.
        long recentReadingsCount = meterReadingRepository.count((root, query, cb) ->
                cb.greaterThanOrEqualTo(root.get("readingDate"), thirtyDaysAgo));

        // Count flagged readings
        Specification<com.example.metermestrobackend.model.MeterReading> flaggedSpec = (root, query, cb) ->
                cb.equal(root.get("flagged"), true);
        long flaggedReadingsCount = meterReadingRepository.count(flaggedSpec);

        log.debug("Stats calculated: Users={}, Units={}, Buildings={}, Complexes={}, RecentReadings(Placeholder)={}, Flagged={}",
                totalUsers, totalUnits, totalBuildings, totalComplexes, recentReadingsCount, flaggedReadingsCount);

        return new AdminDashboardStatsDto(
                totalUsers,
                totalUnits,
                totalBuildings,
                totalComplexes,
                recentReadingsCount, // Using placeholder count
                flaggedReadingsCount
        );
    }
}