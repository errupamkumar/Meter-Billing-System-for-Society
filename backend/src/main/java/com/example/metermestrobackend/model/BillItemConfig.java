package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "BillItemConfig")
@Data
@NoArgsConstructor
public class BillItemConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "housingComplexId") // Nullable for global configs
    private HousingComplex housingComplex;

    private String buildingType; // Optional: Specific building type like 'Flats', 'Villa'

    @Column(nullable = false, precision = 19, scale = 4) // Higher precision for rates
    private BigDecimal rate;

    @Column(nullable = false)
    private String rateUnit; // 'sq.ft.', 'fixed', 'kWh', etc.

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CalculationBasis calculationBasis;

    @Column(nullable = false)
    private boolean isTaxable;

    @Column(nullable = false)
    private LocalDate validFrom;

    private LocalDate validUntil; // Null if active indefinitely

    private Integer displayOrder;

    private String sacCode; // Service Accounting Code

    public enum CalculationBasis {
        AREA, FIXED_AMOUNT, USAGE, OTHER, COMPLEX_WEIGHTED_CAPACITY
    }
}
