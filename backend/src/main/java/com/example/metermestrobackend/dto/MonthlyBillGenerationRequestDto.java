
package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
public class MonthlyBillGenerationRequestDto {

    @NotBlank(message = "Complex ID is required.")
    private String complexId;

    @NotNull(message = "Billing year is required.")
    @Min(value = 2000, message = "Year must be valid.")
    private Integer billYear;

    @NotNull(message = "Billing month is required.")
    @Min(value = 1, message = "Month must be between 1 and 12.")
    private Integer billMonth;

    // Option 1: Aggregated common meter readings
    private BigDecimal totalCurrentCommonReading; // Sum of current readings of all common meters for the complex
    private BigDecimal totalLastCommonReading;    // Sum of last readings of all common meters for the complex

    // Option 2: Individual common meter readings (if more granular control is needed)
    // private List<ComplexCommonMeterReadingDto> commonMeterReadings;

    // Option 3: Or directly provide the total cost to be distributed (less automated)
    // private BigDecimal totalCommonElectricityCostToDistribute;

    @NotEmpty(message = "At least one bill item configuration must be selected.")
    private List<String> selectedBillItemConfigIds; // IDs of BillItemConfig to apply to all units

    // If generating for specific units within the complex rather than all
    private List<String> targetUnitIds; // Optional: if null or empty, generate for all units in complex
}
