package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.MeterReading;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor; // Import JpaSpecificationExecutor
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
// Extend JpaSpecificationExecutor for dynamic queries
public interface MeterReadingRepository extends JpaRepository<MeterReading, String>, JpaSpecificationExecutor<MeterReading> {
    List<MeterReading> findByMeterIdOrderByReadingDateDesc(String meterId);

    Page<MeterReading> findByMeterIdOrderByReadingDateDesc(String meterId, Pageable pageable);

    Optional<MeterReading> findFirstByMeterIdOrderByReadingDateDesc(String meterId);

    Optional<MeterReading> findFirstByMeterIdAndReadingDateLessThanEqualOrderByReadingDateDesc(String meterId, LocalDateTime date);

    //Optional<MeterReading> findFirstByMeterIdAndReadingDateTimeBeforeOrderByReadingDateTimeDesc(String meterId, LocalDateTime date);

    List<MeterReading> findByReadingDateBetween(LocalDateTime startDate, LocalDateTime endDate);

    List<MeterReading> findByMeterIdAndReadingDateBetweenOrderByReadingDateDesc(String meterId, LocalDateTime startDate, LocalDateTime endDate);

    List<MeterReading> findByFlagged(boolean flagged);

    // Find readings by year and month across all meters
    List<MeterReading> findByReadingYearAndReadingMonthOrderByReadingDateDesc(int year, int month);

    // Find readings for a specific meter by year and month
    List<MeterReading> findByMeterIdAndReadingYearAndReadingMonthOrderByReadingDateDesc(String meterId, int year, int month);

    // JpaSpecificationExecutor provides findAll(Specification, Pageable) which will be used for search
    Page<MeterReading> findByEnteredByUserId(String userId, Pageable pageable);
}