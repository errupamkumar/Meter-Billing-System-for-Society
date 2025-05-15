package com.example.metermestrobackend.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
public class ResidentDetailDto {

    // User Details
    private String userId;
    private String name;
    private String email;
    private String role;
    private String status;

    // Unit Association Details (Assuming one primary residence for simplicity)
    private String unitId;
    private String unitNumber;
    private BigDecimal areaSqFt;
    private String relationshipType; // e.g., OWNER, TENANT

    // Building Details
    private String buildingId;
    private String buildingName;
    private String buildingType;

    // Complex Details
    private String complexId;
    private String complexName;
    private String complexAddress;
    private String complexState;
    private String complexStateCode;

    // Company Details (Optional)
    private String companyId;
    private String companyName;

}
