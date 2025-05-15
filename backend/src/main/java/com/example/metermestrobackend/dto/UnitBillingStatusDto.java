package com.example.metermestrobackend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UnitBillingStatusDto {
    private String unitId;
    private String unitNumber;
    private String residentName; // Primary resident
    private String buildingName;
    private String complexName;
    private BillStatus currentBillStatus;
    private String existingBillId; // If bill exists
    private BigDecimal areaSqFt; // For reference

    public enum BillStatus {
        NOT_GENERATED,
        GENERATED,
        SENT,
        PAID,
        PARTIALLY_PAID,
        OVERDUE,
        CANCELLED
    }
}
