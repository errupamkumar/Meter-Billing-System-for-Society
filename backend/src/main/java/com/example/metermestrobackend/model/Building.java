package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;
import java.util.List;

@Entity
@Table(name = "Building", indexes = {@Index(name = "idx_building_society", columnList = "societyId"), @Index(name = "idx_building_complex", columnList = "housingComplexId")})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Building implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    /** Tenant key: the id of the owning HousingComplex (society). */
    @Column(name = "societyId")
    private String societyId;

    @Column(nullable = false)
    private String name; // e.g., "Block A", "Tower West", "BX/12 Daisy"

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "housingComplexId", nullable = false)
    private HousingComplex housingComplex;

    /**
     * Type of building structure, e.g., 'Flats', 'Bungalow', 'Duplex', 'Villa'.
     */
    private String type;
    /**
     * Meter capacity of the building in Watts.
     * Example: 750, 1000, 2000
     */
    private Integer meterCapacityWatts; // Added new attribute


    @OneToMany(mappedBy = "building", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Unit> units;

    @OneToMany(mappedBy = "building", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Meter> commonMeters;
}
