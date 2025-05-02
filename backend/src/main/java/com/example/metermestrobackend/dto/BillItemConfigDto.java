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
}

