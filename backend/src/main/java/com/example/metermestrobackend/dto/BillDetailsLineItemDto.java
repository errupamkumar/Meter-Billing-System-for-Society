package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.BillItemConfig;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class BillDetailsLineItemDto {
    private String id;
    // private String billId; // Often not needed in DTO if part of BillDto list
    private String billItemConfigId;
    private String description;
    private BigDecimal rate;
    private String rateUnit;
    private BigDecimal quantity;
    private BillItemConfig.CalculationBasis calculationBasis;
    private boolean isTaxable;
    private BigDecimal taxableAmount;
    private BigDecimal nonTaxableAmount;
    private BigDecimal total;
    private Integer displayOrder;
    private String sacCode;
}
