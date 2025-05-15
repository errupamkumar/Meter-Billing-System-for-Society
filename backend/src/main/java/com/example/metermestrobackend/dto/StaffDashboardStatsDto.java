package com.example.metermestrobackend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StaffDashboardStatsDto {
    private long readingsDue; // Count of units/meters needing reading this period
    private long readingsEnteredToday; // Count of readings entered today
    private long flaggedReadings; // Count of readings currently flagged
}
