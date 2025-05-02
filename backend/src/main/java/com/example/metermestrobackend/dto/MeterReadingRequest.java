package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class MeterReadingRequest {

    @NotNull(message = "Reading value is required.")
    @Positive(message = "Reading must be a positive number.")
    private BigDecimal readingValue;

    @NotNull(message = "Reading date is required.")
    @PastOrPresent(message = "Reading date cannot be in the future.")
    private LocalDateTime readingDate; // Backend will derive month/year from this

    private String notes;

    // meterId will be path variable
    // enteredBy will be derived from authenticated user server-side
}
