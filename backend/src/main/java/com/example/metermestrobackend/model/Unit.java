package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;
import java.util.List;

@Entity
@Table(name = "Unit", indexes = {@Index(name = "idx_unit_society", columnList = "societyId"), @Index(name = "idx_unit_building", columnList = "buildingId")})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Unit implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    /** Tenant key: the id of the owning HousingComplex (society). */
    @Column(name = "societyId")
    private String societyId;

    /**
     * The identifier of the unit within the building, e.g., "101", "A-205", "Wing C".
     */
    @Column(nullable = false)
    private String number;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "buildingId", nullable = false)
    private Building building;

    /**
     * Area of the unit in square feet, used for maintenance and other area-based charges.
     * Example: 1340.00
     */
    @Column(precision = 10, scale = 2)
    private BigDecimal areaSqFt;

    @OneToMany(mappedBy = "unit", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY) // Reverted to LAZY
    private List<UnitResident> unitResidents;

    @OneToMany(mappedBy = "unit", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Meter> meters; // Unit-specific meters
}


