package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.StaffDashboardStatsDto;
import com.example.metermestrobackend.repository.MeterReadingRepository;
import com.example.metermestrobackend.repository.MeterRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Service
public class StaffDashboardService {

    private static final Logger log = LoggerFactory.getLogger(StaffDashboardService.class);

    @Autowired
    private MeterReadingRepository meterReadingRepository;

    @Autowired
    private MeterRepository meterRepository; // Needed for total meters/units if calculating 'readingsDue'

    public StaffDashboardStatsDto getDashboardStats() {
        log.debug("Calculating staff dashboard stats...");

        // 1. Readings Entered Today
        LocalDateTime startOfDay = LocalDateTime.of(LocalDate.now(), LocalTime.MIN);
        LocalDateTime endOfDay = LocalDateTime.of(LocalDate.now(), LocalTime.MAX);
        Specification<com.example.metermestrobackend.model.MeterReading> readingsTodaySpec = (root, query, cb) ->
                cb.between(root.get("readingDate"), startOfDay, endOfDay);
        long readingsEnteredToday = meterReadingRepository.count(readingsTodaySpec);
        log.debug("Readings entered today: {}", readingsEnteredToday);


        // 2. Flagged Readings
        Specification<com.example.metermestrobackend.model.MeterReading> flaggedSpec = (root, query, cb) ->
                cb.equal(root.get("flagged"), true);
        long flaggedReadings = meterReadingRepository.count(flaggedSpec);
        log.debug("Total flagged readings: {}", flaggedReadings);


        // 3. Readings Due (Placeholder Logic)
        // This is complex. It depends on the billing cycle and which meters haven't had a reading
        // within the current expected period. A simple placeholder might be total meters minus
        // meters read this month, but that's inaccurate. Needs a proper definition.
        // For now, returning a placeholder value.
        long readingsDue = calculateReadingsDuePlaceholder();
        log.debug("Readings due (placeholder): {}", readingsDue);


        return new StaffDashboardStatsDto(readingsDue, readingsEnteredToday, flaggedReadings);
    }


    // Placeholder method - replace with actual logic based on billing cycle definition
    private long calculateReadingsDuePlaceholder() {
        // Example: Count total active meters - meters read in current month/cycle
        // This requires knowing the current billing cycle start/end dates.
        // For simplicity, just return a mock value or count meters not read in the current month.
        // int currentMonth = LocalDate.now().getMonthValue();
        // int currentYear = LocalDate.now().getYear();
        // long metersReadThisMonth = meterReadingRepository.countMetersReadInMonth(currentYear, currentMonth); // Requires custom query
        // long totalActiveMeters = meterRepository.count(); // Count active meters
        // return totalActiveMeters - metersReadThisMonth;
        return 15; // Mock value
    }
}
