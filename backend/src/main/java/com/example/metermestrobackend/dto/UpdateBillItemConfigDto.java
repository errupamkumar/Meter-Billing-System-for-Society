package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class UpdateBillItemConfigDto {

    @NotBlank(message = "Id is required")
    private String id;

    @NotBlank(message = "Description is required")
    private String description;

    private String housingComplexId;

    private String buildingType;

    @NotNull(message = "Rate is required")
    private BigDecimal rate;

    @NotBlank(message = "Rate unit is required")
    private String rateUnit;

    @NotBlank(message = "Calculation basis is required")
    private String calculationBasis;

    @NotNull(message = "Taxable is required")
    private boolean isTaxable;

    @NotNull(message = "Valid from date is required")
    private LocalDate validFrom;

    private LocalDate validUntil;

    private Integer displayOrder;

    private String sacCode;
    /** MONTHLY (default), QUARTERLY, HALF_YEARLY or ANNUAL */
    private String ratePeriod;
    /** ALL (default), OWNER_OCCUPIED or TENANT_OCCUPIED */
    private String applicability;
    /** For PERCENT_OF_HEAD: the base charge head's id */
    private String baseConfigId;
}
