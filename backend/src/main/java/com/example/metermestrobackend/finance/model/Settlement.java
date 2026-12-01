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

/** Money received against an invoice, or paid against an expense. */
@Entity
@Table(name = "fin_settlement", indexes = {@Index(name = "idx_fin_settlement_society", columnList = "society_id"), @Index(name = "idx_fin_settlement_account", columnList = "account_id")})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Settlement implements TenantOwned {

    public enum Kind { INVOICE_RECEIPT, EXPENSE_PAYMENT }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Kind kind;

    @Column(name = "document_id", nullable = false, length = 64)
    private String documentId;

    @Column(name = "settlement_date", nullable = false)
    private LocalDate date;

    @Column(precision = 19, scale = 2, nullable = false)
    private BigDecimal amount;

    /** Cash or bank account the money moved through. */
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "account_id", nullable = false)
    private FinAccount account;

    @Column(length = 40)
    private String mode;

    @Column(length = 120)
    private String reference;

    @Column(name = "voucher_id", length = 64)
    private String voucherId;

    @Column(name = "created_by", length = 120)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
