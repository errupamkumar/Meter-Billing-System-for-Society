package com.example.metermestrobackend.dto.lookup;

import lombok.Data;

@Data
public class ComplexLookupDto {
    private String id;
    private String name;
    private String address;
    private String state;
    private String stateCode;
    private String realEstateCompanyId; // Added missing field
    // Include company details if needed
    // private RealEstateCompanyLookupDto company;
}
