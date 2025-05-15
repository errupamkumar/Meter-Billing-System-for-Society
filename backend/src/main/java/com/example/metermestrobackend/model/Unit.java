package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Entity
@Table(name = "Unit")
@Data
@NoArgsConstructor
public class Unit {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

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


