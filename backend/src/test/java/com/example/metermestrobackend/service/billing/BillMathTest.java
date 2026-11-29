package com.example.metermestrobackend.service.billing;

import com.example.metermestrobackend.model.BillItemConfig.RatePeriod;
import com.example.metermestrobackend.model.BillingProfile.InterestMethod;
import com.example.metermestrobackend.model.BillingProfile.Rounding;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Maintenance-bill arithmetic, checked against the client's own spreadsheet figures. */
class BillMathTest {

    private static BigDecimal d(String v) {
        return new BigDecimal(v);
    }

    private static void same(String expected, BigDecimal actual) {
        assertEquals(0, d(expected).compareTo(actual), () -> "expected " + expected + " but was " + actual);
    }

    /** Sinking fund ₹2.50 / sq ft / year and repair fund ₹7.50 / sq ft / year, billed monthly, rounded to the rupee. */
    @ParameterizedTest
    @CsvSource({
            "2.50, 370, 77", "2.50, 306, 64", "2.50, 643, 134", "2.50, 704, 147",
            "7.50, 370, 231", "7.50, 306, 191", "7.50, 643, 402", "7.50, 704, 440"})
    void annualAreaRatesMatchTheClientSheet(String rate, String area, String expected) {
        same(expected, BillMath.round(BillMath.monthlyAmount(d(rate), d(area), RatePeriod.ANNUAL), Rounding.NEAREST_RUPEE));
    }

    @Test
    void ratePeriodsDivideIntoMonths() {
        same("100", BillMath.monthlyAmount(d("100"), BigDecimal.ONE, RatePeriod.MONTHLY));
        same("100", BillMath.monthlyAmount(d("300"), BigDecimal.ONE, RatePeriod.QUARTERLY));
        same("100", BillMath.monthlyAmount(d("600"), BigDecimal.ONE, RatePeriod.HALF_YEARLY));
        same("100", BillMath.monthlyAmount(d("1200"), BigDecimal.ONE, RatePeriod.ANNUAL));
        same("100", BillMath.monthlyAmount(d("100"), BigDecimal.ONE, null));
    }

    @Test
    void nonOccupancyChargeIsAPercentageOfServiceCharges() {
        same("120", BillMath.percentOf(d("1200"), d("10")));
    }

    @Test
    void roundingModes() {
        same("77.08", BillMath.round(d("77.0833"), Rounding.NONE));
        same("77", BillMath.round(d("77.0833"), Rounding.NEAREST_RUPEE));
        same("78", BillMath.round(d("77.5"), Rounding.NEAREST_RUPEE));
        same("78", BillMath.round(d("77.01"), Rounding.UP_RUPEE));
        same("77", BillMath.round(d("77.99"), Rounding.DOWN_RUPEE));
        same("77.08", BillMath.round(d("77.0833"), null));
    }

    /** "Interest@21%" on the outstanding, monthly: 1628 → 28 and 38181 → 668 in the client's sheet. */
    @ParameterizedTest
    @CsvSource({"1628, 28", "38181, 668", "1374, 24"})
    void annualRateChargedMonthly(String dues, String expected) {
        same(expected, BillMath.interest(InterestMethod.ANNUAL_RATE_MONTHLY, d(dues), d("21"), null, null, 30, Rounding.NEAREST_RUPEE));
    }

    @Test
    void otherInterestMethods() {
        // Daily: 10,000 × 12% × 73 days / 365 = 240
        same("240", BillMath.interest(InterestMethod.ANNUAL_RATE_DAILY, d("10000"), d("12"), null, null, 73, Rounding.NONE));
        // Legacy flat % from Billing settings (the pre-existing behaviour)
        same("20", BillMath.interest(InterestMethod.FLAT_PERCENT, d("1000"), null, d("2"), null, 10, Rounding.NONE));
        same("150", BillMath.interest(InterestMethod.FIXED_AMOUNT, d("1000"), null, null, d("150"), 10, Rounding.NONE));
        same("0", BillMath.interest(InterestMethod.NONE, d("1000"), d("21"), d("2"), d("150"), 10, Rounding.NONE));
        // Nothing owed, nothing charged; negative days never produce negative interest.
        same("0", BillMath.interest(InterestMethod.ANNUAL_RATE_MONTHLY, BigDecimal.ZERO, d("21"), null, null, 30, Rounding.NONE));
        same("0", BillMath.interest(InterestMethod.ANNUAL_RATE_DAILY, d("1000"), d("21"), null, null, -5, Rounding.NONE));
    }

    @Test
    void interestLabelShowsTheRate() {
        assertEquals("Interest@21%", BillMath.interestLabel("Interest@{RATE}%", d("21.00")));
        assertEquals("Interest @ 10.5% p.a.", BillMath.interestLabel("Interest @ {RATE}% p.a.", d("10.50")));
        assertEquals("Delayed payment charges", BillMath.interestLabel(null, d("21")));
    }
}
