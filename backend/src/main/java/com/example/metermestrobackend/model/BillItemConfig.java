package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "BillItemConfig")
@Data
@NoArgsConstructor
// Reuses the existing housingComplexId column as the tenant key. Null-permitting so that
// platform-wide "global" configs (housingComplexId IS NULL) remain visible to every society.
@Filter(name = "tenantFilter", condition = "(housing_complex_id = :societyId OR housing_complex_id IS NULL)")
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

    /**
     * How often the rate applies. A rate of ₹2.50/sq.ft. per year is billed as rate ÷ 12 each month.
     * Null (rows created before this field existed) means MONTHLY.
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "rate_period", length = 20)
    private RatePeriod ratePeriod;

    /** Which units the head is charged to. Null means ALL. */
    @Enumerated(EnumType.STRING)
    @Column(name = "applicability", length = 30)
    private Applicability applicability;

    /** For PERCENT_OF_HEAD: the charge head this one is a percentage of (rate = the percentage). */
    @Column(name = "base_config_id", length = 64)
    private String baseConfigId;

    public RatePeriod effectiveRatePeriod() {
        return ratePeriod == null ? RatePeriod.MONTHLY : ratePeriod;
    }

    public Applicability effectiveApplicability() {
        return applicability == null ? Applicability.ALL : applicability;
    }

    public enum RatePeriod {
        MONTHLY(1), QUARTERLY(3), HALF_YEARLY(6), ANNUAL(12);

        private final int months;

        RatePeriod(int months) {
            this.months = months;
        }

        public int months() {
            return months;
        }
    }

    /** TENANT_OCCUPIED: let-out units (a tenant is on the unit), e.g. non-occupancy charges. */
    public enum Applicability { ALL, OWNER_OCCUPIED, TENANT_OCCUPIED }

    public enum CalculationBasis {
        AREA, FIXED_AMOUNT, USAGE, OTHER, COMPLEX_WEIGHTED_CAPACITY,
        /** rate % of another charge head on the same bill (e.g. non-occupancy = 10% of service charges) */
        PERCENT_OF_HEAD
    }
}
