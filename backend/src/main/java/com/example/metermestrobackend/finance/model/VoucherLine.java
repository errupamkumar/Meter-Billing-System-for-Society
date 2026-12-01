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

/** One debit or credit line of a voucher. Exactly one of debit / credit is non-zero. */
@Entity
@Table(name = "fin_voucher_line", indexes = {@Index(columnList = "society_id,account_id"), @Index(name = "idx_fin_voucher_line_voucher", columnList = "voucher_id")})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class VoucherLine implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "voucher_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Voucher voucher;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "account_id", nullable = false)
    private FinAccount account;

    /** Customer or vendor this line belongs to (sub-ledger), if any. */
    @Column(name = "party_id", length = 64)
    private String partyId;

    @Column(precision = 19, scale = 2, nullable = false)
    private BigDecimal debit = BigDecimal.ZERO;

    @Column(precision = 19, scale = 2, nullable = false)
    private BigDecimal credit = BigDecimal.ZERO;

    @Column(length = 500)
    private String description;

    @Column(name = "line_order", nullable = false)
    private int lineOrder;
}
