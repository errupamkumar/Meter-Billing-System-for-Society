package com.example.metermestrobackend.finance.web;

import com.example.metermestrobackend.finance.dto.ReportDtos.*;
import com.example.metermestrobackend.finance.service.MaintenanceSyncService;
import com.example.metermestrobackend.finance.service.Periods;
import com.example.metermestrobackend.finance.service.ReportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

/** Dashboard and financial reports. Each read first brings maintenance billing up to date (throttled). */
@RestController
@RequestMapping("/api/finance")
public class FinanceReportsController {

    private final ReportService reports;
    private final MaintenanceSyncService sync;

    public FinanceReportsController(ReportService reports, MaintenanceSyncService sync) {
        this.reports = reports;
        this.sync = sync;
    }

    @GetMapping("/dashboard")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public Dashboard dashboard(@RequestParam(defaultValue = "MONTH") String granularity,
                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        sync.syncIfDue();
        return reports.dashboard(Periods.granularity(granularity), date == null ? LocalDate.now() : date);
    }

    @GetMapping("/reports/trial-balance")
    @PreAuthorize("@perm.has('REPORTS_VIEW')")
    public TrialBalance trialBalance(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate asOf) {
        sync.syncIfDue();
        return reports.trialBalance(asOf);
    }

    @GetMapping("/reports/profit-and-loss")
    @PreAuthorize("@perm.has('REPORTS_VIEW')")
    public ProfitAndLoss profitAndLoss(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                       @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                       @RequestParam(defaultValue = "true") boolean compare) {
        sync.syncIfDue();
        return reports.profitAndLoss(from, to, compare);
    }

    @GetMapping("/reports/balance-sheet")
    @PreAuthorize("@perm.has('REPORTS_VIEW')")
    public BalanceSheet balanceSheet(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate asOf,
                                     @RequestParam(defaultValue = "true") boolean compare) {
        sync.syncIfDue();
        return reports.balanceSheet(asOf, compare);
    }

    @GetMapping("/reports/cash-flow")
    @PreAuthorize("@perm.has('REPORTS_VIEW')")
    public CashFlow cashFlow(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                             @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        sync.syncIfDue();
        return reports.cashFlow(from, to);
    }

    @GetMapping("/reports/ledger")
    @PreAuthorize("@perm.has('REPORTS_VIEW')")
    public Ledger ledger(@RequestParam String accountId,
                         @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                         @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        sync.syncIfDue();
        return reports.ledger(accountId, from, to);
    }

    @GetMapping("/reports/periodic")
    @PreAuthorize("@perm.has('REPORTS_VIEW')")
    public PeriodicSummary periodic(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                    @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                    @RequestParam(defaultValue = "MONTH") String granularity) {
        sync.syncIfDue();
        return reports.periodic(from, to, Periods.granularity(granularity));
    }

    @GetMapping("/reports/receivables")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public Aging receivables(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate asOf) {
        sync.syncIfDue();
        return reports.receivables(asOf == null ? LocalDate.now() : asOf);
    }

    @GetMapping("/reports/payables")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public Aging payables(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate asOf) {
        return reports.payables(asOf == null ? LocalDate.now() : asOf);
    }

    @GetMapping("/reports/expenses")
    @PreAuthorize("@perm.has('REPORTS_VIEW')")
    public ExpenseReport expenses(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                  @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                  @RequestParam(defaultValue = "true") boolean compare,
                                  @RequestParam(defaultValue = "MONTH") String granularity) {
        sync.syncIfDue();
        return reports.expenseReport(from, to, compare, Periods.granularity(granularity));
    }

    @GetMapping("/reports/invoices")
    @PreAuthorize("@perm.has('REPORTS_VIEW')")
    public InvoiceReport invoices(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                  @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                  @RequestParam(defaultValue = "true") boolean compare) {
        return reports.invoiceReport(from, to, compare);
    }
}
