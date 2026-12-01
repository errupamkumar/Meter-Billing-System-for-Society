package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.Month;
import java.time.Year;

@Entity
@Table(name = "MeterReading", indexes = {@Index(name = "idx_reading_society_date", columnList = "societyId,readingDate"), @Index(name = "idx_reading_meter_date", columnList = "meterId,readingDate")})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class MeterReading implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    /** Tenant key: the id of the owning HousingComplex (society). */
    @Column(name = "societyId")
    private String societyId;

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
