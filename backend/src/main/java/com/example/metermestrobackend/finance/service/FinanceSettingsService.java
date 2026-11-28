package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.dto.FinanceDtos.*;
import com.example.metermestrobackend.finance.model.FinanceSettings;
import com.example.metermestrobackend.finance.repository.FinanceSettingsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDate;
import java.util.*;

/** Reads and writes the society's finance configuration, creating defaults on first use. */
@Service
public class FinanceSettingsService {

    public static final List<String> KPI_KEYS = List.of("REVENUE", "EXPENSES", "NET_PROFIT", "RECEIVABLES", "INVOICES", "PAYABLES", "CASH_BANK", "COLLECTIONS");
    public static final List<String> WIDGET_KEYS = List.of("TREND", "EXPENSE_BREAKDOWN", "RECEIVABLES_AGING", "RECENT_VOUCHERS");
    private static final Set<String> DEFAULT_HIDDEN_KPIS = Set.of("COLLECTIONS");

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final FinanceSettingsRepository repository;

    public FinanceSettingsService(FinanceSettingsRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public FinanceSettings entity() {
        String society = FinanceContext.society();
        return repository.findBySocietyId(society).orElseGet(() -> {
            FinanceSettings s = new FinanceSettings();
            s.setSocietyId(society);
            return repository.save(s);
        });
    }

    @Transactional
    public SettingsDto get() {
        return toDto(entity());
    }

    @Transactional
    public SettingsDto update(SettingsDto d) {
        FinanceSettings s = entity();
        s.setInvoicePrefix(d.invoicePrefix().trim());
        s.setInvoiceNumberFormat(d.invoiceNumberFormat().trim());
        s.setNumberPadding(d.numberPadding());
        s.setResetNumberingYearly(d.resetNumberingYearly());
        s.setInvoiceTitle(d.invoiceTitle().trim());
        s.setInvoiceTerms(d.invoiceTerms());
        s.setInvoiceFooter(d.invoiceFooter());
        s.setInvoiceTemplate(d.invoiceTemplate() == null ? "CLASSIC" : d.invoiceTemplate());
        s.setShowTaxBreakdown(d.showTaxBreakdown());
        s.setShowBankDetails(d.showBankDetails());
        s.setBankDetails(d.bankDetails());
        s.setDefaultDueDays(d.defaultDueDays());
        s.setDefaultTaxRate(d.defaultTaxRate());
        s.setInvoiceApprovalRequired(d.invoiceApprovalRequired());
        s.setExpenseApprovalLimit(d.expenseApprovalLimit());
        s.setFyStartMonth(d.fyStartMonth());
        s.setSyncMaintenance(d.syncMaintenance());
        s.setModulesJson(write(d.modules()));
        s.setDashboardJson(write(normalise(d.dashboard())));
        Set<String> keys = new HashSet<>();
        for (CustomField f : d.customFields()) {
            if (!keys.add(f.key())) throw new IllegalArgumentException("Custom field keys must be unique: " + f.key());
        }
        if (d.customFields().size() > 10) throw new IllegalArgumentException("Use at most 10 custom fields.");
        s.setCustomFieldsJson(write(d.customFields()));
        return toDto(repository.save(s));
    }

    public Modules modules(FinanceSettings s) {
        return read(s.getModulesJson(), new TypeReference<Modules>() {}, new Modules(true, true, true, true));
    }

    public DashboardConfig dashboard(FinanceSettings s) {
        return normalise(read(s.getDashboardJson(), new TypeReference<DashboardConfig>() {}, null));
    }

    public List<CustomField> customFields(FinanceSettings s) {
        return read(s.getCustomFieldsJson(), new TypeReference<List<CustomField>>() {}, List.of());
    }

    /** Keeps the admin's order and visibility, drops unknown keys and appends new ones. */
    static DashboardConfig normalise(DashboardConfig c) {
        return new DashboardConfig(merge(c == null ? null : c.kpis(), KPI_KEYS, DEFAULT_HIDDEN_KPIS),
                merge(c == null ? null : c.widgets(), WIDGET_KEYS, Set.of()));
    }

    private static List<CardConfig> merge(List<CardConfig> saved, List<String> known, Set<String> hiddenByDefault) {
        List<CardConfig> out = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        if (saved != null) {
            for (CardConfig c : saved) {
                if (known.contains(c.key()) && seen.add(c.key())) out.add(c);
            }
        }
        for (String k : known) {
            if (seen.add(k)) out.add(new CardConfig(k, !hiddenByDefault.contains(k)));
        }
        return out;
    }

    public SettingsDto toDto(FinanceSettings s) {
        return new SettingsDto(s.getInvoicePrefix(), s.getInvoiceNumberFormat(), s.getNumberPadding(), s.isResetNumberingYearly(),
                s.getInvoiceTitle(), s.getInvoiceTerms(), s.getInvoiceFooter(), s.getInvoiceTemplate(), s.isShowTaxBreakdown(),
                s.isShowBankDetails(), s.getBankDetails(), s.getDefaultDueDays(), s.getDefaultTaxRate(), s.isInvoiceApprovalRequired(),
                s.getExpenseApprovalLimit(), s.getFyStartMonth(), s.isSyncMaintenance(), modules(s), dashboard(s), customFields(s),
                formatInvoiceNumber(s, LocalDate.now(), -1));
    }

    /** Applies the configured number format. value &lt; 0 renders a preview placeholder for the next number. */
    public static String formatInvoiceNumber(FinanceSettings s, LocalDate date, long value) {
        String seq = value < 0 ? "N".repeat(Math.max(1, s.getNumberPadding())) : SequenceService.pad(value, s.getNumberPadding());
        return s.getInvoiceNumberFormat()
                .replace("{PREFIX}", s.getInvoicePrefix())
                .replace("{FY}", SequenceService.fyLabel(date, s.getFyStartMonth()))
                .replace("{YYYY}", String.valueOf(date.getYear()))
                .replace("{MM}", String.format("%02d", date.getMonthValue()))
                .replace("{SEQ}", seq);
    }

    public static String invoiceSeries(FinanceSettings s, LocalDate date) {
        return s.isResetNumberingYearly() ? "INVOICE:" + SequenceService.fyLabel(date, s.getFyStartMonth()) : "INVOICE";
    }

    private static String write(Object value) {
        try {
            return JSON.writeValueAsString(value);
        } catch (JacksonException e) {
            throw new IllegalArgumentException("Could not save settings: " + e.getOriginalMessage());
        }
    }

    private static <T> T read(String json, TypeReference<T> type, T fallback) {
        if (json == null || json.isBlank()) return fallback;
        try {
            return JSON.readValue(json, type);
        } catch (JacksonException e) {
            return fallback;
        }
    }

    public static Map<String, String> readMap(String json) {
        return read(json, new TypeReference<Map<String, String>>() {}, Map.of());
    }

    public static String writeMap(Map<String, String> map) {
        return map == null || map.isEmpty() ? null : write(map);
    }
}
