package com.example.metermestrobackend.dto.lookup;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class UnitLookupDto {
    private String id;
    private String number;
    private BigDecimal areaSqFt;
    private String residentName; // Denormalized primary resident name
    // Include building ID/name if needed
    // private String buildingId;
    // private String buildingName;
}
