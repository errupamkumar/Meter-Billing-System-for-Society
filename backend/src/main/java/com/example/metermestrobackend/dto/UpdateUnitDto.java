package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class UpdateUnitDto {

    @NotBlank(message = "Unit ID is required")
    private String id; // Included for identifying the unit to update

    @NotBlank(message = "Unit number is required")
    private String number;

    @NotBlank(message = "Building ID is required")
    private String buildingId;

    @NotNull(message = "Area is required")
    @PositiveOrZero(message = "Area must be zero or positive")
    private BigDecimal areaSqFt;

    // Resident management might be handled via separate endpoints
}
