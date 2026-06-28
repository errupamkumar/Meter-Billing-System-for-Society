package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.Meter;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateMeterRequestDto {

    @NotBlank(message = "Meter ID (Serial Number) is required.")
    private String id; // This will be the Meter's actual ID (serial number)

    @NotNull(message = "Meter type is required.")
    private Meter.MeterType type;

    /** Which utility this meter measures. Defaults to ELECTRICITY when omitted. */
    private Meter.UtilityType utilityType = Meter.UtilityType.ELECTRICITY;

    @NotBlank(message = "Location description is required.")
    private String locationDescription;

    // Optional: Provide ONE of these based on the 'type'
    private String unitId;
    private String buildingId;
    private String complexId;

    // Last reading info is not set during creation directly via this DTO.
    // It will be updated when the first reading is entered.
}
