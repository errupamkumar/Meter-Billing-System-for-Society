package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;
import java.util.List;

@Entity
@Table(name = "HousingComplex")
@Data
@NoArgsConstructor
// The complex IS the tenant, so it filters on its own id (no separate societyId column needed).
@Filter(name = "tenantFilter", condition = "id = :societyId")
public class HousingComplex {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "realEstateCompanyId", nullable = false)
    private RealEstateCompany realEstateCompany;

    @Column(nullable = false)
    private String address;

    private String state; // e.g., Jharkhand
    private String stateCode; // e.g., 20

    @OneToMany(mappedBy = "housingComplex", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Building> buildings;

    @OneToMany(mappedBy = "complex", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Meter> commonMeters;
}
