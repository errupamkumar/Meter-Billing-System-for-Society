package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.model.FinSequence;
import com.example.metermestrobackend.finance.repository.FinSequenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/** Locked, per-society counters for voucher, invoice and expense numbers. */
@Service
public class SequenceService {

    private final FinSequenceRepository repository;

    public SequenceService(FinSequenceRepository repository) {
        this.repository = repository;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public long next(String societyId, String series) {
        FinSequence seq = repository.findBySocietyIdAndSeries(societyId, series).orElseGet(() -> {
            FinSequence s = new FinSequence();
            s.setSocietyId(societyId);
            s.setSeries(series);
            return repository.saveAndFlush(s);
        });
        long value = seq.getNextValue();
        seq.setNextValue(value + 1);
        repository.save(seq);
        return value;
    }

    /** Financial-year label, e.g. "26-27" for a date in FY 2026-27 when the year starts in April. */
    public static String fyLabel(LocalDate date, int fyStartMonth) {
        int startYear = date.getMonthValue() >= fyStartMonth ? date.getYear() : date.getYear() - 1;
        if (fyStartMonth == 1) return String.valueOf(startYear);
        return String.format("%02d-%02d", startYear % 100, (startYear + 1) % 100);
    }

    /** First day of the financial year containing the date. */
    public static LocalDate fyStart(LocalDate date, int fyStartMonth) {
        int startYear = date.getMonthValue() >= fyStartMonth ? date.getYear() : date.getYear() - 1;
        return LocalDate.of(startYear, fyStartMonth, 1);
    }

    public static String pad(long value, int width) {
        return String.format("%0" + Math.max(1, width) + "d", value);
    }
}
