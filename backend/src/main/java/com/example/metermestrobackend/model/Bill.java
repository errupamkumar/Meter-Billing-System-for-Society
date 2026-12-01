package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.ToString;
import lombok.EqualsAndHashCode;
import org.hibernate.annotations.Filter;


import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
// Bill numbers are unique per society (each society has its own series, e.g. "001/26-27").
@Table(name = "Bill", uniqueConstraints = @UniqueConstraint(name = "uk_bill_society_number", columnNames = {"societyId", "billNumber"}),
        indexes = {@Index(name = "idx_bill_unit", columnList = "unitId"), @Index(name = "idx_bill_start_reading", columnList = "startReadingId"), @Index(name = "idx_bill_end_reading", columnList = "endReadingId")})
@Getter
@Setter
@NoArgsConstructor
@ToString(exclude = {"details", "payments", "unit", "startReading", "endReading"})
@EqualsAndHashCode(exclude = {"details", "payments", "unit", "startReading", "endReading"})
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Bill implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    /** Tenant key: the id of the owning HousingComplex (society). */
    @Column(name = "societyId")
    private String societyId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "unitId", nullable = false)
    private Unit unit;

    @Column(nullable = false)
    private String billNumber;

    @Column(nullable = false)
    private LocalDate billDate;

    @Column(nullable = false)
    private int billMonth;

    @Column(nullable = false)
    private int billYear;

    @Column(nullable = false)
    private LocalDate dueDate;

    @Column(nullable = false)
    private LocalDate billPeriodStart;

    @Column(nullable = false)
    private LocalDate billPeriodEnd;

    // Financial Summary
    @Column(precision = 15, scale = 2)
    private BigDecimal previousDues = BigDecimal.ZERO;
    @Column(precision = 15, scale = 2)
    private BigDecimal credits = BigDecimal.ZERO;
    @Column(precision = 15, scale = 2)
    private BigDecimal balanceCarriedForward = BigDecimal.ZERO;
    @Column(precision = 15, scale = 2)
    private BigDecimal delayedPaymentCharges = BigDecimal.ZERO;
    @Column(precision = 15, scale = 2)
    private BigDecimal currentCharges = BigDecimal.ZERO;
    @Column(precision = 15, scale = 2)
    private BigDecimal amountDue = BigDecimal.ZERO;
    private String amountDueInWords;

    // Tax Summary
    @Column(precision = 15, scale = 2)
    private BigDecimal taxableAmountTotal = BigDecimal.ZERO;
    @Column(precision = 15, scale = 2)
    private BigDecimal nonTaxableAmountTotal = BigDecimal.ZERO;
    @Column(precision = 5, scale = 2)
    private BigDecimal cgstRate;
    @Column(precision = 5, scale = 2)
    private BigDecimal sgstRate;
    @Column(precision = 5, scale = 2)
    private BigDecimal igstRate;
    @Column(precision = 15, scale = 2)
    private BigDecimal cgstAmount = BigDecimal.ZERO;
    @Column(precision = 15, scale = 2)
    private BigDecimal sgstAmount = BigDecimal.ZERO;
    @Column(precision = 15, scale = 2)
    private BigDecimal igstAmount = BigDecimal.ZERO;
    @Column(precision = 15, scale = 2)
    private BigDecimal totalGstAmount = BigDecimal.ZERO;

    /** Rounding adjustment added to the amount due (billing profile → total rounding). */
    @Column(name = "round_off", precision = 19, scale = 2)
    private BigDecimal roundOff;

    /** Label printed for delayed payment charges, e.g. "Interest@21%" (from the billing profile). */
    @Column(name = "interest_label", length = 60)
    private String interestLabel;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BillStatus status = BillStatus.DRAFT;

    private LocalDateTime paymentDate;

    // Electricity Calculation Context (Optional but useful)
    @Column(precision = 15, scale = 2)
    private BigDecimal usageKwh;
    @Column(precision = 19, scale = 4)
    private BigDecimal billingRatePerKwh;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "startReadingId")
    private MeterReading startReading;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "endReadingId")
    private MeterReading endReading;

    private LocalDateTime generatedAt;

    @OneToMany(mappedBy = "bill", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("displayOrder ASC")
    private List<BillDetailsLineItem> details = new ArrayList<>();

    @OneToMany(mappedBy = "bill", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @OrderBy("paymentDate DESC")
    private List<Payment> payments = new ArrayList<>();


    public enum BillStatus {
        DRAFT, GENERATED, SENT, PAID, PARTIALLY_PAID, OVERDUE, CANCELLED
    }
}