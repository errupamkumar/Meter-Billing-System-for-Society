package com.example.metermestrobackend.finance.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * An expense or purchase bill. Paid immediately (from cash or bank) or recorded as payable to a
 * vendor and settled later (accounts payable).
 */
@Entity
@Table(name = "fin_expense", uniqueConstraints = @UniqueConstraint(columnNames = {"society_id", "number"}),
        indexes = {@Index(name = "idx_fin_expense_party", columnList = "party_id"), @Index(name = "idx_fin_expense_account", columnList = "account_id")})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Expense implements TenantOwned {

    public enum Status { UNPAID, PARTIALLY_PAID, PAID, CANCELLED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(nullable = false, length = 40)
    private String number;

    @Column(name = "expense_date", nullable = false)
    private LocalDate date;

    @Column(name = "due_date")
    private LocalDate dueDate;

    /** Expense (or asset) account debited. */
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "account_id", nullable = false)
    private FinAccount account;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "party_id")
    private Party vendor;

    @Column(nullable = false, length = 300)
    private String description;

    @Column(precision = 19, scale = 2, nullable = false)
    private BigDecimal amount = BigDecimal.ZERO;

    @Column(name = "tax_rate", precision = 7, scale = 2, nullable = false)
    private BigDecimal taxRate = BigDecimal.ZERO;

    @Column(name = "tax_amount", precision = 19, scale = 2, nullable = false)
    private BigDecimal taxAmount = BigDecimal.ZERO;

    @Column(precision = 19, scale = 2, nullable = false)
    private BigDecimal total = BigDecimal.ZERO;

    @Column(name = "amount_paid", precision = 19, scale = 2, nullable = false)
    private BigDecimal amountPaid = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.UNPAID;

    /** Vendor's bill or receipt number. */
    @Column(length = 80)
    private String reference;

    @Column(length = 1000)
    private String notes;

    @Column(name = "voucher_id", length = 64)
    private String voucherId;

    @Column(name = "created_by", length = 120)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public BigDecimal getBalance() {
        return total.subtract(amountPaid);
    }
}
