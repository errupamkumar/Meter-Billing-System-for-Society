package com.example.metermestrobackend.finance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Report shapes. "previous" values are the comparison period (null when not requested). */
public final class ReportDtos {

    private ReportDtos() {
    }

    public record PeriodDto(LocalDate from, LocalDate to, String label) {}

    public record Row(String accountId, String code, String name, BigDecimal amount, BigDecimal previous) {}

    public record Section(String key, String label, List<Row> rows, BigDecimal total, BigDecimal previousTotal) {}

    public record TrialBalanceRow(String accountId, String code, String name, String group, String nature, BigDecimal debit, BigDecimal credit) {}

    public record TrialBalance(LocalDate asOf, List<TrialBalanceRow> rows, BigDecimal totalDebit, BigDecimal totalCredit, boolean balanced) {}

    public record ProfitAndLoss(PeriodDto period, PeriodDto previousPeriod, List<Section> sections,
                                BigDecimal grossProfit, BigDecimal previousGrossProfit,
                                BigDecimal totalIncome, BigDecimal previousTotalIncome,
                                BigDecimal totalExpenses, BigDecimal previousTotalExpenses,
                                BigDecimal netProfit, BigDecimal previousNetProfit) {}

    public record BalanceSheet(LocalDate asOf, LocalDate previousAsOf, List<Section> assets, List<Section> liabilities, List<Section> equity,
                               BigDecimal surplus, BigDecimal previousSurplus, BigDecimal openingDifference,
                               BigDecimal totalAssets, BigDecimal previousTotalAssets,
                               BigDecimal totalLiabilitiesAndEquity, BigDecimal previousTotalLiabilitiesAndEquity, boolean balanced) {}

    public record CashFlowItem(String label, BigDecimal inflow, BigDecimal outflow, BigDecimal net) {}

    public record CashFlowSection(String key, String label, List<CashFlowItem> items, BigDecimal net) {}

    public record CashFlow(PeriodDto period, BigDecimal openingCash, List<CashFlowSection> sections, BigDecimal netChange,
                           BigDecimal closingCash, List<Row> closingByAccount) {}

    public record LedgerLine(String voucherId, String voucherNumber, String voucherType, LocalDate date, String narration,
                             String counterAccounts, BigDecimal debit, BigDecimal credit, BigDecimal balance) {}

    public record Ledger(String accountId, String code, String name, String group, PeriodDto period, BigDecimal opening,
                         List<LedgerLine> lines, BigDecimal totalDebit, BigDecimal totalCredit, BigDecimal closing) {}

    public record Bucket(String key, String label, LocalDate from, LocalDate to, BigDecimal income, BigDecimal expenses,
                         BigDecimal net, BigDecimal cashIn, BigDecimal cashOut, long salesVouchers) {}

    public record PeriodicSummary(PeriodDto period, String granularity, List<Bucket> buckets, Bucket total) {}

    public record AgingRow(String partyId, String partyName, BigDecimal notDue, BigDecimal d1to30, BigDecimal d31to60,
                           BigDecimal d61to90, BigDecimal over90, BigDecimal total, int documents) {}

    public record Aging(LocalDate asOf, List<AgingRow> rows, AgingRow total, BigDecimal memberDues) {}

    public record NamedAmount(String id, String name, BigDecimal amount, BigDecimal previous, long count) {}

    public record ExpenseReport(PeriodDto period, PeriodDto previousPeriod, BigDecimal total, BigDecimal previousTotal,
                                List<NamedAmount> byCategory, List<NamedAmount> byVendor, List<Bucket> series,
                                List<FinanceDtos.ExpenseDto> expenses) {}

    public record InvoiceReport(PeriodDto period, PeriodDto previousPeriod, long count, long previousCount,
                                BigDecimal invoiced, BigDecimal previousInvoiced, BigDecimal received, BigDecimal outstanding,
                                List<NamedAmount> byStatus, List<NamedAmount> byCustomer, List<FinanceDtos.InvoiceDto> invoices) {}

    public record Kpi(String key, String label, BigDecimal value, BigDecimal previous, Double changePercent, String format, boolean higherIsBetter) {}

    public record TrendPoint(String label, LocalDate from, BigDecimal revenue, BigDecimal expenses, BigDecimal net) {}

    public record Dashboard(String granularity, PeriodDto period, PeriodDto previousPeriod, List<Kpi> kpis, List<TrendPoint> trend,
                            List<NamedAmount> expenseBreakdown, AgingRow receivablesAging, List<FinanceDtos.VoucherDto> recentVouchers,
                            FinanceDtos.DashboardConfig config, String lastSync) {}
}
