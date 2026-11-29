package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.Bill;
import com.example.metermestrobackend.dto.lookup.BuildingLookupDto; // Use lookup DTOs for nested details
import com.example.metermestrobackend.dto.lookup.ComplexLookupDto;
import com.example.metermestrobackend.dto.lookup.RealEstateCompanyLookupDto;
import com.example.metermestrobackend.dto.lookup.UnitLookupDto;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class BillDto {
    private String id;
    private String unitId;
    private String billNumber;
    private LocalDate billDate;
    private int billMonth;
    private int billYear;
    private LocalDate dueDate;
    private LocalDate billPeriodStart;
    private LocalDate billPeriodEnd;

    // Financial Summary
    private BigDecimal previousDues;
    private BigDecimal credits;
    private BigDecimal balanceCarriedForward;
    private BigDecimal delayedPaymentCharges;
    private BigDecimal currentCharges;
    private BigDecimal amountDue;
    private String amountDueInWords;

    // Details & Tax
    private List<BillDetailsLineItemDto> details;
    private BigDecimal taxableAmountTotal;
    private BigDecimal nonTaxableAmountTotal;
    private BigDecimal cgstRate;
    private BigDecimal sgstRate;
    private BigDecimal igstRate;
    private BigDecimal cgstAmount;
    private BigDecimal sgstAmount;
    private BigDecimal igstAmount;
    private BigDecimal totalGstAmount;
    private BigDecimal roundOff;
    private String interestLabel;

    // Status
    private Bill.BillStatus status;
    private LocalDateTime paymentDate;

    // Electricity Context
    private BigDecimal usageKwh;
    private BigDecimal billingRatePerKwh;
    private MeterReadingDto startReading; // Use DTO for readings
    private MeterReadingDto endReading;   // Use DTO for readings

    private LocalDateTime generatedAt;

    // Denormalized Lookups
    private UnitLookupDto unitDetails;
    private BuildingLookupDto buildingDetails;
    private ComplexLookupDto complexDetails;
    private RealEstateCompanyLookupDto companyDetails;
    // User details might not be needed directly on Bill DTO if UnitLookupDto has resident name
    // private List<UserLookupDto> userDetails;

}
