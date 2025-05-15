package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "LedgerEntry")
@Data
@NoArgsConstructor
public class LedgerEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "userId", nullable = false)
    private User user; // The resident

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "unitId", nullable = false)
    private Unit unit; // The unit associated with this entry

    @Column(nullable = false)
    private LocalDate entryDate; // Date of the transaction

    @Column(length = 255)
    private String documentNumber; // Bill number, Payment ID, etc.

    @Column(columnDefinition = "TEXT")
    private String narration; // Description of the transaction

    @Enumerated(EnumType.STRING)
    @Column(length = 10, nullable = false)
    private LedgerEntryType entryType; // DEBIT or CREDIT

    @Column(precision = 19, scale = 2)
    private BigDecimal debitAmount;

    @Column(precision = 19, scale = 2)
    private BigDecimal creditAmount;

    @Column(precision = 19, scale = 2)
    private BigDecimal balanceAfterTransaction; // Running balance

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "relatedBillId")
    private Bill relatedBill;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "relatedPaymentId")
    private Payment relatedPayment;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public enum LedgerEntryType {
        DEBIT, CREDIT, OPENING_BALANCE
    }
}
