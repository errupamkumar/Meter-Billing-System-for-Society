package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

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

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enteredByUserId", nullable = false) // Changed from enteredBy
    private User enteredByUser;

    private String notes;

    /**
     * Indicates a potential issue with the reading that requires review
     * (e.g., value is lower than the previous reading).
     */
    private Boolean flagged;
}
