
package com.example.metermestrobackend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MonthlyBillGenerationResponseDto {
    private int billsGenerated;
    private int billsUpdated;
    private int unitsProcessed;
    private BigDecimal totalAmountBilled;
    private String message;
}
