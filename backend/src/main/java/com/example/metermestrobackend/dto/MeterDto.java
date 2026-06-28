package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.Meter;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class MeterDto {
    private String id;
    private Meter.MeterType type;
    private Meter.UtilityType utilityType;
    private String ownerId; // ID of Unit, Building, or Complex
    private String locationDescription;
    private BigDecimal lastReading;
    private LocalDateTime lastReadingDate;
    private Integer lastReadingYear;
    private Integer lastReadingMonth;
    private String buildingId; // Denormalized
    private String complexId; // Denormalized
    private String unitNumber; // Denormalized if applicable
    private String buildingName; // Denormalized if applicable
    private String complexName; // Denormalized if applicable
}
