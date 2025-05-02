package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Entity
@Table(name = "RealEstateCompany")
@Data
@NoArgsConstructor
public class RealEstateCompany {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String name;

    private String regnNo; // Registration number
    private String address; // Registered office address
    private String pan; // PAN number
    private String gstin; // GST Identification Number
    private String sac; // Service Accounting Code
    private String logoUrl; // URL for the company logo

    @OneToMany(mappedBy = "realEstateCompany", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<HousingComplex> housingComplexes;
}
