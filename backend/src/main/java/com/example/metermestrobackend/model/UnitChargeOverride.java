package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;

/**
 * A unit-specific amount for one charge head, e.g. parking ₹100 for shop 2 and ₹0 for everyone
 * else, or "no non-occupancy charge for flat 101". Applied when that unit's bill is calculated.
 */
@Entity
@Table(name = "unit_charge_override", uniqueConstraints = @UniqueConstraint(columnNames = {"unit_id", "bill_item_config_id"}))
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class UnitChargeOverride implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(name = "unit_id", nullable = false, length = 64)
    private String unitId;

    @Column(name = "bill_item_config_id", nullable = false, length = 64)
    private String billItemConfigId;

    /** Monthly amount for this unit (replaces the charge head's calculation). Null with excluded = true. */
    @Column(precision = 19, scale = 2)
    private BigDecimal amount;

    /** The head is not charged to this unit at all. */
    @Column(nullable = false)
    private boolean excluded;

    @Column(length = 300)
    private String note;
}
