package com.example.metermestrobackend.service.billing;

import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.BillingProfile;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Pure maintenance-bill arithmetic, driven by the society's billing profile. No database access,
 * so every rule is unit-tested in isolation (BillMathTest).
 */
public final class BillMath {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal TWELVE = new BigDecimal("12");
    private static final BigDecimal DAYS_IN_YEAR = new BigDecimal("365");

    private BillMath() {
    }

    /** Monthly amount for rate × quantity when the rate is stated per month, quarter, half-year or year. */
    public static BigDecimal monthlyAmount(BigDecimal rate, BigDecimal quantity, BillItemConfig.RatePeriod period) {
        BigDecimal months = BigDecimal.valueOf(period == null ? 1 : period.months());
        return nz(rate).multiply(nz(quantity)).divide(months, 6, RoundingMode.HALF_UP);
    }

    /** percent % of a base amount. */
    public static BigDecimal percentOf(BigDecimal base, BigDecimal percent) {
        return nz(base).multiply(nz(percent)).divide(HUNDRED, 6, RoundingMode.HALF_UP);
    }

    /** Rounds to paise, or to a whole rupee as configured. */
    public static BigDecimal round(BigDecimal value, BillingProfile.Rounding rounding) {
        BigDecimal v = nz(value);
        return switch (rounding == null ? BillingProfile.Rounding.NONE : rounding) {
            case NONE -> v.setScale(2, RoundingMode.HALF_UP);
            case NEAREST_RUPEE -> v.setScale(0, RoundingMode.HALF_UP).setScale(2, RoundingMode.UNNECESSARY);
            case UP_RUPEE -> v.setScale(0, RoundingMode.CEILING).setScale(2, RoundingMode.UNNECESSARY);
            case DOWN_RUPEE -> v.setScale(0, RoundingMode.FLOOR).setScale(2, RoundingMode.UNNECESSARY);
        };
    }

    /**
     * Interest (delayed payment charges) on unpaid dues for one bill.
     *
     * @param dues              outstanding brought forward
     * @param daysOverdue       days past the previous bill's due date (after the grace period is applied by the caller)
     * @param legacyFlatPercent the flat % used by FLAT_PERCENT (Billing settings → late fee %)
     */
    public static BigDecimal interest(BillingProfile.InterestMethod method, BigDecimal dues, BigDecimal annualRate,
                                      BigDecimal legacyFlatPercent, BigDecimal fixedAmount, long daysOverdue,
                                      BillingProfile.Rounding rounding) {
        BigDecimal d = nz(dues);
        if (d.signum() <= 0 || method == null || method == BillingProfile.InterestMethod.NONE) return BigDecimal.ZERO.setScale(2);
        BigDecimal raw = switch (method) {
            case FLAT_PERCENT -> percentOf(d, legacyFlatPercent);
            case ANNUAL_RATE_MONTHLY -> percentOf(d, nz(annualRate)).divide(TWELVE, 6, RoundingMode.HALF_UP);
            case ANNUAL_RATE_DAILY -> percentOf(d, nz(annualRate)).multiply(BigDecimal.valueOf(Math.max(0, daysOverdue)))
                    .divide(DAYS_IN_YEAR, 6, RoundingMode.HALF_UP);
            case FIXED_AMOUNT -> nz(fixedAmount);
            case NONE -> BigDecimal.ZERO;
        };
        return round(raw, rounding);
    }

    /** "Interest@{RATE}%" → "Interest@21%" (trailing zeros dropped). */
    public static String interestLabel(String template, BigDecimal annualRate) {
        String rate = nz(annualRate).stripTrailingZeros().toPlainString();
        return (template == null || template.isBlank() ? "Delayed payment charges" : template).replace("{RATE}", rate);
    }

    public static BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }
}
