package com.example.metermestrobackend.service.billing;

import java.time.LocalDate;
import java.util.regex.Pattern;

/**
 * Bill numbers from a society's format. Tokens: {PREFIX}, {FY} ("26-27"), {YYYY}, {MM}, {UNIT}, {SEQ}.
 * The sequence comes from a locked per-society counter that restarts each financial year, so two
 * bills can never share a number (this replaces the old count-based scheme, QA report D-06).
 */
public final class BillNumberFormat {

    private static final Pattern ALLOWED = Pattern.compile("^[A-Za-z0-9 /_.\\-{}]{1,60}$");

    private BillNumberFormat() {
    }

    public static String format(String pattern, String prefix, LocalDate billMonth, int fyStartMonth, String unitNumber, long sequence, int padding) {
        String p = pattern == null || pattern.isBlank() ? "{SEQ}/{FY}" : pattern;
        return p.replace("{PREFIX}", prefix == null ? "" : prefix)
                .replace("{FY}", fyLabel(billMonth, fyStartMonth))
                .replace("{YYYY}", String.valueOf(billMonth.getYear()))
                .replace("{MM}", String.format("%02d", billMonth.getMonthValue()))
                .replace("{UNIT}", unitNumber == null ? "" : unitNumber)
                .replace("{SEQ}", String.format("%0" + Math.max(1, Math.min(padding, 8)) + "d", sequence));
    }

    /** "26-27" for a month in FY 2026-27 (or "2026" when the year starts in January). */
    public static String fyLabel(LocalDate date, int fyStartMonth) {
        int start = date.getMonthValue() >= fyStartMonth ? date.getYear() : date.getYear() - 1;
        if (fyStartMonth == 1) return String.valueOf(start);
        return String.format("%02d-%02d", start % 100, (start + 1) % 100);
    }

    /** Validation for the settings screen: must contain {SEQ} (or {UNIT} with a period token) and only safe characters. */
    public static String validate(String pattern) {
        if (pattern == null || pattern.isBlank()) return "Enter a bill number format.";
        if (!ALLOWED.matcher(pattern).matches()) return "Use letters, digits, / - _ . and the tokens only.";
        if (!pattern.contains("{SEQ}")) return "The bill number format must contain {SEQ} so every bill gets a unique number.";
        String stripped = pattern.replaceAll("\\{(PREFIX|FY|YYYY|MM|UNIT|SEQ)}", "");
        if (stripped.contains("{") || stripped.contains("}")) return "Unknown token. Use {PREFIX}, {FY}, {YYYY}, {MM}, {UNIT} and {SEQ}.";
        return null;
    }
}
