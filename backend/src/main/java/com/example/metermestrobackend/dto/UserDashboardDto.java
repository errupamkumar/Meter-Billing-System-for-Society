package com.example.metermestrobackend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserDashboardDto {
    // Current Meter Reading Info
    private BigDecimal currentReadingValue;
    private LocalDateTime currentReadingDate;

    // Usage Info
    private BigDecimal lastMonthUsageKwh;

    // Current Bill Info
    private BigDecimal currentBillAmountDue;
    private LocalDate currentBillDueDate;
    private String currentBillStatus; // e.g., "PAID", "DUE", "OVERDUE"
    private String currentBillId;

    // Unit Info (Denormalized for display)
    private String unitId; // Added in the 2026 migration: lets the resident portal query its own ledger
    private String unitNumber;
    private String buildingName;
    private String complexName;
}
