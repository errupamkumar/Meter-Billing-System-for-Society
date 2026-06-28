package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.Meter;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateMeterRequestDto {

    @NotNull(message = "Meter type is required.")
    private Meter.MeterType type;

    /** Which utility this meter measures. */
    private Meter.UtilityType utilityType;

    @NotBlank(message = "Location description is required.")
    private String locationDescription;

    // Optional: Provide ONE of these based on the 'type' to change association
    private String unitId;
    private String buildingId;
    private String complexId;

    // Last reading info is not updated via this DTO.
    // It is updated when a new reading is entered via the MeterReading endpoint.
}
