package com.example.metermestrobackend.finance.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A double-entry voucher (Tally terminology). Every financial event (invoice, receipt, expense,
 * payment, manual journal, synced maintenance bill) is one voucher whose lines balance.
 * Vouchers are never edited: a mistake is cancelled (excluded from reports) and posted again.
 */
@Entity
@Table(name = "fin_voucher", uniqueConstraints = @UniqueConstraint(columnNames = {"society_id", "number"}),
        indexes = {@Index(columnList = "society_id,voucher_date"), @Index(columnList = "society_id,source_type,source_id")})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Voucher implements TenantOwned {

    public enum Type { JOURNAL, SALES, RECEIPT, PURCHASE, PAYMENT, CONTRA }

    public enum Status { POSTED, CANCELLED }

    /** What created the voucher; with sourceId it makes automatic posting idempotent. */
    public enum Source { MANUAL, INVOICE, INVOICE_RECEIPT, EXPENSE, EXPENSE_PAYMENT, MAINTENANCE_BILL, MAINTENANCE_PAYMENT }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Enumerated(EnumType.STRING)
    @Column(name = "voucher_type", nullable = false, length = 20)
    private Type type;

    @Column(nullable = false, length = 40)
    private String number;

    @Column(name = "voucher_date", nullable = false)
    private LocalDate date;

    @Column(length = 1000)
    private String narration;

    @Column(length = 120)
    private String reference;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 30)
    private Source source = Source.MANUAL;

    @Column(name = "source_id", length = 64)
    private String sourceId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.POSTED;

    @Column(precision = 19, scale = 2, nullable = false)
    private BigDecimal amount = BigDecimal.ZERO;

    @Column(name = "created_by", length = 120)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @Column(name = "cancel_reason", length = 500)
    private String cancelReason;

    @OneToMany(mappedBy = "voucher", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("lineOrder ASC")
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private List<VoucherLine> lines = new ArrayList<>();
}
