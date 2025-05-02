package com.example.metermestrobackend.dto.lookup;

import lombok.Data;

@Data
public class RealEstateCompanyLookupDto {
    private String id;
    private String name;
    private String regnNo;
    private String address;
    private String pan;
    private String gstin;
    private String sac;
    private String logoUrl;
}
