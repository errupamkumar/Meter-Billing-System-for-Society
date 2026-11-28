package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.dto.ReportDtos.PeriodDto;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Report periods: daily, monthly and yearly (financial year) ranges and their comparison periods. */
public final class Periods {

    public enum Granularity { DAY, MONTH, YEAR }

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter MONTH = DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter SHORT_DAY = DateTimeFormatter.ofPattern("d MMM", Locale.ENGLISH);
    private static final DateTimeFormatter SHORT_MONTH = DateTimeFormatter.ofPattern("MMM yy", Locale.ENGLISH);

    private Periods() {
    }

    public static Granularity granularity(String g) {
        if (g == null || g.isBlank()) return Granularity.MONTH;
        return Granularity.valueOf(g.trim().toUpperCase(Locale.ROOT));
    }

    /** The day, month or financial year containing the anchor date. */
    public static PeriodDto containing(Granularity g, LocalDate anchor, int fyStartMonth) {
        return switch (g) {
            case DAY -> new PeriodDto(anchor, anchor, DAY.format(anchor));
            case MONTH -> {
                LocalDate from = anchor.withDayOfMonth(1);
                yield new PeriodDto(from, from.plusMonths(1).minusDays(1), MONTH.format(from));
            }
            case YEAR -> {
                LocalDate from = SequenceService.fyStart(anchor, fyStartMonth);
                String label = fyStartMonth == 1 ? "FY " + from.getYear() : String.format("FY %d–%02d", from.getYear(), (from.getYear() + 1) % 100);
                yield new PeriodDto(from, from.plusYears(1).minusDays(1), label);
            }
        };
    }

    /** The comparison period: the previous day, month or year; otherwise the same length just before. */
    public static PeriodDto previous(LocalDate from, LocalDate to) {
        if (from.getDayOfMonth() == 1 && to.equals(to.withDayOfMonth(to.lengthOfMonth()))) {
            long months = ChronoUnit.MONTHS.between(from, to.plusDays(1));
            LocalDate pFrom = from.minusMonths(months);
            LocalDate pTo = from.minusDays(1);
            return new PeriodDto(pFrom, pTo, label(pFrom, pTo));
        }
        long days = ChronoUnit.DAYS.between(from, to) + 1;
        LocalDate pTo = from.minusDays(1);
        LocalDate pFrom = pTo.minusDays(days - 1);
        return new PeriodDto(pFrom, pTo, label(pFrom, pTo));
    }

    public static String label(LocalDate from, LocalDate to) {
        if (from.equals(to)) return DAY.format(from);
        if (from.getDayOfMonth() == 1 && to.equals(from.plusMonths(1).minusDays(1))) return MONTH.format(from);
        return DAY.format(from) + " – " + DAY.format(to);
    }

    public static PeriodDto of(LocalDate from, LocalDate to) {
        if (from == null || to == null) throw new IllegalArgumentException("Choose a period.");
        if (to.isBefore(from)) throw new IllegalArgumentException("The end date is before the start date.");
        if (ChronoUnit.DAYS.between(from, to) > 366 * 20) throw new IllegalArgumentException("Choose a period of at most 20 years.");
        return new PeriodDto(from, to, label(from, to));
    }

    /** Consecutive buckets covering [from, to]. */
    public static List<PeriodDto> buckets(Granularity g, LocalDate from, LocalDate to, int fyStartMonth) {
        List<PeriodDto> out = new ArrayList<>();
        LocalDate cursor = from;
        int guard = 0;
        while (!cursor.isAfter(to) && guard++ < 400) {
            PeriodDto p = containing(g, cursor, fyStartMonth);
            LocalDate bFrom = p.from().isBefore(from) ? from : p.from();
            LocalDate bTo = p.to().isAfter(to) ? to : p.to();
            String label = switch (g) {
                case DAY -> SHORT_DAY.format(bFrom);
                case MONTH -> SHORT_MONTH.format(bFrom);
                case YEAR -> p.label();
            };
            out.add(new PeriodDto(bFrom, bTo, label));
            cursor = p.to().plusDays(1);
        }
        return out;
    }

    /** The trend window ending with the given period: 14 days, 12 months or 5 years. */
    public static List<PeriodDto> trend(Granularity g, PeriodDto current, int fyStartMonth) {
        LocalDate start = switch (g) {
            case DAY -> current.from().minusDays(13);
            case MONTH -> current.from().minusMonths(11);
            case YEAR -> current.from().minusYears(4);
        };
        return buckets(g, start, current.to(), fyStartMonth);
    }
}
