package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.Month;
import java.time.Year;

@Entity
@Table(name = "MeterReading")
@Data
@NoArgsConstructor
public class MeterReading {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meterId", nullable = false)
    private Meter meter; // Link to the Meter

    // Use BigDecimal for readings
    @Column(nullable = false, precision = 15, scale = 2) // Adjust precision as needed
    private BigDecimal readingValue;

    @Column(nullable = false)
    private LocalDateTime readingDate;

    @Column(nullable = false)
    private Integer readingYear; // Year the reading pertains to

    @Column(nullable = false)
    private Integer readingMonth; // Month number (1-12) the reading pertains to

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enteredByUserId", nullable = false) // Changed from enteredBy
    private User enteredByUser;

    private String notes;

    /**
     * Indicates a potential issue with the reading that requires review
     * (e.g., value is lower than the previous reading).
     */
    private Boolean flagged;

    @PrePersist
    @PreUpdate
    protected void onSave() {
        if (readingDate != null) {
            readingYear = readingDate.getYear();
            readingMonth = readingDate.getMonthValue();
        }
    }
}
