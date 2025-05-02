package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "Meter")
@Data
@NoArgsConstructor
public class Meter {

    @Id
    // Use String ID for potentially non-numeric serial numbers
    private String id; // Unique meter identifier (e.g., serial number)

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MeterType type;

    /**
     * User-friendly description of the meter's location or purpose.
     * Examples: "Apt 101", "Block A - Staircase", "Complex Alpha - Street Lights North"
     */
    @Column(nullable = false)
    private String locationDescription;

    // Use BigDecimal for readings to handle potential precision
    @Column(precision = 15, scale = 2) // Adjust precision as needed
    private BigDecimal lastReading;

    private LocalDateTime lastReadingDate;

    private Integer lastReadingYear; // Year the last reading pertains to

    private Integer lastReadingMonth; // Month number (1-12) the last reading pertains to

    // Relationships based on type
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "unitId") // Nullable because meter might belong to building or complex
    private Unit unit; // If type is 'unit'

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "buildingId") // Nullable because meter might belong to unit or complex
    private Building building; // If type is 'building_common' OR denormalized

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "complexId") // Nullable because meter might belong to unit or building
    private HousingComplex complex; // If type is 'complex_common' OR denormalized

    @OneToMany(mappedBy = "meter", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<MeterReading> meterReadings;


    public enum MeterType {
        UNIT, BUILDING_COMMON, COMPLEX_COMMON
    }
}
