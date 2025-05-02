package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.Meter; // Import Meter to use MeterType enum
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class MeterReadingDto {
    private String id;
    private String meterId;
    private String meterLocationDescription; // Denormalized from Meter
    private Meter.MeterType meterType; // Denormalized from Meter
    private BigDecimal readingValue;
    private LocalDateTime readingDate;
    private Integer readingYear;
    private Integer readingMonth;
    private String enteredByUserId;
    private String enteredByUserName; // Denormalized from User
    private String notes;
    private Boolean flagged;
}
