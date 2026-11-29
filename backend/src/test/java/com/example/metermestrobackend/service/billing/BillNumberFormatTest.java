package com.example.metermestrobackend.service.billing;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

/** Configurable bill numbers: the client's "139/26-27" and other common formats. */
class BillNumberFormatTest {

    private static final LocalDate OCT_2026 = LocalDate.of(2026, 10, 1);

    @Test
    void theClientFormat() {
        assertEquals("139/26-27", BillNumberFormat.format("{SEQ}/{FY}", "", OCT_2026, 4, "101", 139, 1));
    }

    @Test
    void tokensAndPadding() {
        assertEquals("ARG/26-27/A-101-0007", BillNumberFormat.format("ARG/{FY}/{UNIT}-{SEQ}", "", OCT_2026, 4, "A-101", 7, 4));
        assertEquals("MB-2026-10-005", BillNumberFormat.format("{PREFIX}-{YYYY}-{MM}-{SEQ}", "MB", OCT_2026, 4, "A-101", 5, 3));
        assertEquals("12/26-27", BillNumberFormat.format(null, null, OCT_2026, 4, null, 12, 0), "default format, padding clamped to 1");
        assertEquals("00000001/26-27", BillNumberFormat.format("{SEQ}/{FY}", "", OCT_2026, 4, "", 1, 20), "padding clamped to 8");
    }

    @Test
    void financialYearLabels() {
        assertEquals("26-27", BillNumberFormat.fyLabel(LocalDate.of(2026, 4, 1), 4));
        assertEquals("25-26", BillNumberFormat.fyLabel(LocalDate.of(2026, 3, 31), 4));
        assertEquals("99-00", BillNumberFormat.fyLabel(LocalDate.of(2099, 12, 1), 4));
        assertEquals("2026", BillNumberFormat.fyLabel(LocalDate.of(2026, 3, 31), 1), "calendar-year societies");
    }

    @Test
    void validation() {
        assertNull(BillNumberFormat.validate("{SEQ}/{FY}"));
        assertNull(BillNumberFormat.validate("{PREFIX}/{YYYY}/{MM}/{UNIT}-{SEQ}"));
        assertNotNull(BillNumberFormat.validate(""), "required");
        assertNotNull(BillNumberFormat.validate("{FY}/{UNIT}"), "needs {SEQ} so numbers are unique");
        assertNotNull(BillNumberFormat.validate("{SEQ}/{DATE}"), "unknown token");
        assertNotNull(BillNumberFormat.validate("<script>{SEQ}"), "unsafe characters");
    }
}
