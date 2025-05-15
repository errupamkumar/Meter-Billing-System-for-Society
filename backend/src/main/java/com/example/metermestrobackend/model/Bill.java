package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.ToString;
import lombok.EqualsAndHashCode;


import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "Bill")
@Getter
@Setter
@NoArgsConstructor
@ToString(exclude = {"details", "payments", "unit", "startReading", "endReading"}) // Exclude problematic fields from toString
@EqualsAndHashCode(exclude = {"details", "payments", "unit", "startReading", "endReading"}) // Exclude problematic fields from equals/hashCode
public class Bill {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id; // Unique bill identifier

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "unitId", nullable = false)
    private Unit unit; // ID of the Unit being billed

    @Column(nullable = false, unique = true)
    private String billNumber; // Unique bill number

    @Column(nullable = false)
    private LocalDate billDate; // Date when generated

    @Column(nullable = false)
    private int billMonth; // Month number (1-12)

    @Column(nullable = false)
    private int billYear; // Year (e.g., 2024)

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

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BillStatus status = BillStatus.DRAFT;

    private LocalDateTime paymentDate; // Date when the bill was fully paid

    // Electricity Calculation Context (Optional but useful)
    @Column(precision = 15, scale = 2)
    private BigDecimal usageKwh;
    @Column(precision = 19, scale = 4) // Match BillItemConfig rate precision
    private BigDecimal billingRatePerKwh;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "startReadingId")
    private MeterReading startReading;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "endReadingId")
    private MeterReading endReading;

    private LocalDateTime generatedAt;

    @OneToMany(mappedBy = "bill", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER) // Changed to EAGER for simplicity, consider LAZY with DTO projection for performance
    @OrderBy("displayOrder ASC") // Ensure details are ordered
    private List<BillDetailsLineItem> details = new ArrayList<>(); // Initialize to avoid null

    @OneToMany(mappedBy = "bill", cascade = CascadeType.ALL, fetch = FetchType.LAZY) // cascade maybe too aggressive?
    @OrderBy("paymentDate DESC") // Show recent payments first
    private List<Payment> payments = new ArrayList<>(); // Initialize to avoid null


    public enum BillStatus {
        DRAFT, GENERATED, SENT, PAID, PARTIALLY_PAID, OVERDUE, CANCELLED
    }
}
