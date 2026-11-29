package com.example.metermestrobackend.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class BillItemConfigDto {
    private String id;
    private String description;
    private String housingComplexId;
    private String buildingType;
    private BigDecimal rate;
    private String rateUnit;
    private String calculationBasis;
    private boolean isTaxable;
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

