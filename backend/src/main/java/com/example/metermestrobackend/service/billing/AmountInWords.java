package com.example.metermestrobackend.service.billing;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Amounts in words in the Indian numbering system (thousand, lakh, crore), as printed on
 * maintenance bills and receipts: 3284 → "Rupees Three Thousand Two Hundred Eighty-Four Only".
 */
public final class AmountInWords {

    private static final String[] ONES = {"", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
            "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"};
    private static final String[] TENS = {"", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"};

    private AmountInWords() {
    }

    public static String rupees(BigDecimal amount) {
        BigDecimal a = (amount == null ? BigDecimal.ZERO : amount).setScale(2, RoundingMode.HALF_UP);
        boolean negative = a.signum() < 0;
        a = a.abs();
        long rupees = a.longValue();
        int paise = a.remainder(BigDecimal.ONE).movePointRight(2).intValue();
        StringBuilder sb = new StringBuilder(negative ? "Minus Rupees " : "Rupees ");
        sb.append(rupees == 0 ? "Zero" : words(rupees));
        if (paise > 0) sb.append(" and ").append(words(paise)).append(" Paise");
        return sb.append(" Only").toString();
    }

    /** Words for a whole number in the Indian system (no currency). */
    public static String words(long n) {
        if (n == 0) return "Zero";
        StringBuilder sb = new StringBuilder();
        long crore = n / 10_000_000;
        n %= 10_000_000;
        long lakh = n / 100_000;
        n %= 100_000;
        long thousand = n / 1_000;
        n %= 1_000;
        long hundred = n / 100;
        long rest = n % 100;
        if (crore > 0) append(sb, words(crore) + " Crore");
        if (lakh > 0) append(sb, belowHundred((int) lakh) + " Lakh");
        if (thousand > 0) append(sb, belowHundred((int) thousand) + " Thousand");
        if (hundred > 0) append(sb, ONES[(int) hundred] + " Hundred");
        if (rest > 0) append(sb, belowHundred((int) rest));
        return sb.toString();
    }

    private static String belowHundred(int n) {
        if (n < 20) return ONES[n];
        return TENS[n / 10] + (n % 10 == 0 ? "" : "-" + ONES[n % 10]);
    }

    private static void append(StringBuilder sb, String part) {
        if (sb.length() > 0) sb.append(' ');
        sb.append(part);
    }
}
