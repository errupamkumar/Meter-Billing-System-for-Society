package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Entity
@Table(name = "Building")
@Data
@NoArgsConstructor
public class Building {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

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
