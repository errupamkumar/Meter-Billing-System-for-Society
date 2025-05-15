package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.LedgerEntry;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LedgerEntryDto {
    private String id;
    private String userId;
    private String userName;
    private String unitId;
    private String unitNumber;
    private LocalDate entryDate;
    private String documentNumber;
    private String narration;
    private LedgerEntry.LedgerEntryType entryType;
    private BigDecimal debitAmount;
    private BigDecimal creditAmount;
    private BigDecimal balanceAfterTransaction;
    private String relatedBillId;
    private String relatedPaymentId;
}
