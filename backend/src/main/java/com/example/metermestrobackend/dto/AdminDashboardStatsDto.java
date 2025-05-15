package com.example.metermestrobackend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminDashboardStatsDto {
    private long totalUsers;
    private long totalUnits;
    private long totalBuildings;
    private long totalComplexes;
    private long metersWithRecentReadings; // Placeholder
    private long flaggedReadingsCount;
}
