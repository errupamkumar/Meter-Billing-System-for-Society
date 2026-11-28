package com.example.metermestrobackend.finance.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;

/** A ledger account in the society's chart of accounts. */
@Entity
@Table(name = "fin_account", uniqueConstraints = @UniqueConstraint(columnNames = {"society_id", "code"}))
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class FinAccount implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(nullable = false, length = 20)
    private String code;

    @Column(nullable = false, length = 120)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_group", nullable = false, length = 40)
    private AccountGroup group;

    /** Stable key for accounts the system posts to automatically (CASH, BANK, DEBTORS, …). */
    @Column(name = "system_key", length = 40)
    private String systemKey;

    /** Opening balance, signed: positive = debit, negative = credit. */
    @Column(name = "opening_balance", precision = 19, scale = 2, nullable = false)
    private BigDecimal openingBalance = BigDecimal.ZERO;

    @Column(nullable = false)
    private boolean active = true;

    @Column(length = 500)
    private String description;

    public boolean isSystem() {
        return systemKey != null;
    }
}
