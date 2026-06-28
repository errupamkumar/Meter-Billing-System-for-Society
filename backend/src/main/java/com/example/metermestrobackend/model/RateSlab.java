package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;

/**
 * One band of a telescopic (slab) tariff attached to a {@link BillItemConfig}. Consumption from
 * {@code fromUnits} up to {@code toUnits} (null = unbounded) is charged at {@code ratePerUnit}.
 * Tenant-scoped. Example for water: 0–10 kL @ 5, 10–20 kL @ 8, 20+ kL @ 12.
 */
@Entity
@Table(name = "rate_slab")
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class RateSlab implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(name = "bill_item_config_id", nullable = false)
    private String billItemConfigId;

    @Column(name = "from_units", nullable = false, precision = 19, scale = 4)
    private BigDecimal fromUnits = BigDecimal.ZERO;

    /** Upper bound of the band (exclusive); null means unbounded (the top slab). */
    @Column(name = "to_units", precision = 19, scale = 4)
    private BigDecimal toUnits;

    @Column(name = "rate_per_unit", nullable = false, precision = 19, scale = 4)
    private BigDecimal ratePerUnit;
}
