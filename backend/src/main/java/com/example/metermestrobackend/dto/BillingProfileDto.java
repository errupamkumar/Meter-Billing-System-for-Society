package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

/** A society's billing rules and bill format, as edited on Finance → Bill format and rules. */
public record BillingProfileDto(
        @NotBlank @Size(max = 60) String billNumberFormat,
        @Size(max = 20) @Pattern(regexp = "^[A-Za-z0-9/_.\\-]*$", message = "Use letters, digits and / - _ . in the prefix.") String billNumberPrefix,
        @Min(1) @Max(8) int billNumberPadding,
        @Min(1) @Max(12) int fyStartMonth,
        @NotNull @Pattern(regexp = "GENERATION_DATE|FIRST_OF_PERIOD") String billDateRule,
        @NotNull @Pattern(regexp = "DAYS_AFTER_BILL_DATE|DAY_OF_MONTH") String dueRule,
        @Min(1) @Max(28) int dueDayOfMonth,
        @NotNull @Pattern(regexp = "NONE|FLAT_PERCENT|ANNUAL_RATE_MONTHLY|ANNUAL_RATE_DAILY|FIXED_AMOUNT") String interestMethod,
        @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal interestRateAnnual,
        @NotNull @DecimalMin("0") BigDecimal interestFixedAmount,
        @Min(0) @Max(365) int interestGraceDays,
        @NotBlank @Size(max = 60) String interestLabel,
        @NotNull @Pattern(regexp = "NONE|NEAREST_RUPEE|UP_RUPEE|DOWN_RUPEE") String interestRounding,
        boolean gstApplicable,
        @NotNull @Pattern(regexp = "NONE|NEAREST_RUPEE|UP_RUPEE|DOWN_RUPEE") String lineRounding,
        @NotNull @Pattern(regexp = "NONE|NEAREST_RUPEE|UP_RUPEE|DOWN_RUPEE") String totalRounding,
        @NotNull @Pattern(regexp = "CLASSIC_GST|SOCIETY_STANDARD") String layout,
        @NotBlank @Size(max = 80) String billTitle,
        @Size(max = 200) String registrationNumber,
        @NotBlank @Size(max = 30) String unitLabel,
        @NotBlank @Size(max = 30) String commercialUnitLabel,
        boolean showZeroLines,
        @Size(max = 3000) String notes,
        @Size(max = 160) String payeeName,
        @Size(max = 500) String bankDetails,
        @Size(max = 160) String signatoryFor,
        @Size(max = 160) String signatoryTitle,
        @Size(max = 300) String footerNote,
        @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal maxInterestRateAnnual,
        @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal maxPercentOfHead,
        /** Read-only: an example bill number in this format. */
        String sampleBillNumber,
        /** Read-only: compliance and consistency warnings (never blocking). */
        List<String> warnings) {
}
