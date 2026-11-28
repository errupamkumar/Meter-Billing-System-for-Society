package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.dto.FinanceDtos.ExpenseDto;
import com.example.metermestrobackend.finance.dto.FinanceDtos.InvoiceDto;
import com.example.metermestrobackend.finance.dto.ReportDtos.*;
import com.example.metermestrobackend.finance.model.*;
import com.example.metermestrobackend.finance.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Financial statements and reports, all computed from posted vouchers (cancelled vouchers never
 * count). Signed balances are debit-positive throughout and flipped for display where a nature
 * is credit-normal.
 */
@Service
public class ReportService {

    static final LocalDate EPOCH = LocalDate.of(1900, 1, 1);

    private final VoucherLineRepository lines;
    private final VoucherRepository vouchers;
    private final InvoiceRepository invoices;
    private final ExpenseRepository expenses;
    private final AccountService accounts;
    private final FinanceSettingsService settings;

    public ReportService(VoucherLineRepository lines, VoucherRepository vouchers, InvoiceRepository invoices,
                         ExpenseRepository expenses, AccountService accounts, FinanceSettingsService settings) {
        this.lines = lines;
        this.vouchers = vouchers;
        this.invoices = invoices;
        this.expenses = expenses;
        this.accounts = accounts;
        this.settings = settings;
    }

    // ------------------------------------------------------------------ balances
    /** Signed (Dr+) movement per account for posted vouchers in [from, to]. */
    Map<String, BigDecimal> movement(LocalDate from, LocalDate to) {
        Map<String, BigDecimal> out = new HashMap<>();
        for (var t : lines.totalsByAccount(FinanceContext.society(), from, to)) {
            out.put(t.getAccountId(), t.getDebit().subtract(t.getCredit()));
        }
        return out;
    }

    /** Signed (Dr+) closing balance per account as of a date, including opening balances. */
    Map<String, BigDecimal> balancesAsOf(List<FinAccount> chart, LocalDate asOf) {
        Map<String, BigDecimal> mv = movement(EPOCH, asOf);
        Map<String, BigDecimal> out = new HashMap<>();
        for (FinAccount a : chart) out.put(a.getId(), a.getOpeningBalance().add(mv.getOrDefault(a.getId(), BigDecimal.ZERO)));
        return out;
    }

    /** Display value: positive in the account's normal direction. */
    static BigDecimal natural(FinAccount a, BigDecimal signed) {
        return a.getGroup().nature().debitNormal() ? signed : signed.negate();
    }

    private static BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }

    private static Double change(BigDecimal current, BigDecimal previous) {
        if (previous == null || previous.signum() == 0) return null;
        return current.subtract(previous).divide(previous.abs(), 6, java.math.RoundingMode.HALF_UP).doubleValue() * 100;
    }

    // ------------------------------------------------------------------ trial balance
    @Transactional
    public TrialBalance trialBalance(LocalDate asOf) {
        List<FinAccount> chart = accounts.all();
        Map<String, BigDecimal> bal = balancesAsOf(chart, asOf);
        List<TrialBalanceRow> rows = new ArrayList<>();
        BigDecimal dr = BigDecimal.ZERO, cr = BigDecimal.ZERO;
        for (FinAccount a : chart) {
            BigDecimal b = bal.get(a.getId());
            if (b.signum() == 0) continue;
            BigDecimal d = b.signum() > 0 ? b : BigDecimal.ZERO;
            BigDecimal c = b.signum() < 0 ? b.negate() : BigDecimal.ZERO;
            rows.add(new TrialBalanceRow(a.getId(), a.getCode(), a.getName(), a.getGroup().label(), a.getGroup().nature().name(), d, c));
            dr = dr.add(d);
            cr = cr.add(c);
        }
        return new TrialBalance(asOf, rows, dr, cr, dr.compareTo(cr) == 0);
    }

    // ------------------------------------------------------------------ profit and loss
    @Transactional
    public ProfitAndLoss profitAndLoss(LocalDate from, LocalDate to, boolean compare) {
        PeriodDto period = Periods.of(from, to);
        PeriodDto prev = compare ? Periods.previous(from, to) : null;
        List<FinAccount> chart = accounts.all();
        Map<String, BigDecimal> cur = movement(from, to);
        Map<String, BigDecimal> old = prev == null ? Map.of() : movement(prev.from(), prev.to());

        Section directIncome = section("DIRECT_INCOME", "Direct income", chart, EnumSet.of(AccountGroup.DIRECT_INCOME), cur, old, compare);
        Section directExpenses = section("DIRECT_EXPENSES", "Direct expenses", chart, EnumSet.of(AccountGroup.DIRECT_EXPENSES), cur, old, compare);
        Section indirectIncome = section("INDIRECT_INCOME", "Indirect income", chart, EnumSet.of(AccountGroup.INDIRECT_INCOME), cur, old, compare);
        Section indirectExpenses = section("INDIRECT_EXPENSES", "Indirect expenses", chart, EnumSet.of(AccountGroup.INDIRECT_EXPENSES), cur, old, compare);

        BigDecimal gross = directIncome.total().subtract(directExpenses.total());
        BigDecimal income = directIncome.total().add(indirectIncome.total());
        BigDecimal exp = directExpenses.total().add(indirectExpenses.total());
        BigDecimal pGross = null, pIncome = null, pExp = null, pNet = null;
        if (compare) {
            pGross = directIncome.previousTotal().subtract(directExpenses.previousTotal());
            pIncome = directIncome.previousTotal().add(indirectIncome.previousTotal());
            pExp = directExpenses.previousTotal().add(indirectExpenses.previousTotal());
            pNet = pIncome.subtract(pExp);
        }
        return new ProfitAndLoss(period, prev, List.of(directIncome, directExpenses, indirectIncome, indirectExpenses),
                gross, pGross, income, pIncome, exp, pExp, income.subtract(exp), pNet);
    }

    /** Accounts of the given groups with their period amount in the natural direction (zero rows dropped). */
    private static Section section(String key, String label, List<FinAccount> chart, Set<AccountGroup> groups,
                                   Map<String, BigDecimal> cur, Map<String, BigDecimal> old, boolean compare) {
        List<Row> rows = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO, pTotal = BigDecimal.ZERO;
        for (FinAccount a : chart) {
            if (!groups.contains(a.getGroup())) continue;
            BigDecimal c = natural(a, cur.getOrDefault(a.getId(), BigDecimal.ZERO));
            BigDecimal p = compare ? natural(a, old.getOrDefault(a.getId(), BigDecimal.ZERO)) : null;
            if (c.signum() == 0 && (p == null || p.signum() == 0)) continue;
            rows.add(new Row(a.getId(), a.getCode(), a.getName(), c, p));
            total = total.add(c);
            if (p != null) pTotal = pTotal.add(p);
        }
        return new Section(key, label, rows, total, compare ? pTotal : null);
    }

    // ------------------------------------------------------------------ balance sheet
    @Transactional
    public BalanceSheet balanceSheet(LocalDate asOf, boolean compare) {
        List<FinAccount> chart = accounts.all();
        LocalDate prevAsOf = compare ? asOf.minusYears(1) : null;
        Map<String, BigDecimal> cur = balancesAsOf(chart, asOf);
        Map<String, BigDecimal> old = compare ? balancesAsOf(chart, prevAsOf) : Map.of();

        List<Section> assets = groupSections(chart, AccountGroup.Nature.ASSET, cur, old, compare);
        List<Section> liabilities = groupSections(chart, AccountGroup.Nature.LIABILITY, cur, old, compare);
        List<Section> equity = groupSections(chart, AccountGroup.Nature.EQUITY, cur, old, compare);

        BigDecimal surplus = surplus(chart, cur);
        BigDecimal pSurplus = compare ? surplus(chart, old) : null;
        BigDecimal openingDiff = chart.stream().map(FinAccount::getOpeningBalance).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalAssets = sum(assets, false);
        BigDecimal le = sum(liabilities, false).add(sum(equity, false)).add(surplus).add(openingDiff);
        BigDecimal pAssets = compare ? sum(assets, true) : null;
        BigDecimal pLe = compare ? sum(liabilities, true).add(sum(equity, true)).add(pSurplus).add(openingDiff) : null;
        return new BalanceSheet(asOf, prevAsOf, assets, liabilities, equity, surplus, pSurplus, openingDiff,
                totalAssets, pAssets, le, pLe, totalAssets.compareTo(le) == 0);
    }

    /** Income less expenditure from the beginning of the books to the date (the accumulated surplus). */
    private static BigDecimal surplus(List<FinAccount> chart, Map<String, BigDecimal> bal) {
        BigDecimal s = BigDecimal.ZERO;
        for (FinAccount a : chart) {
            AccountGroup.Nature n = a.getGroup().nature();
            if (n == AccountGroup.Nature.INCOME || n == AccountGroup.Nature.EXPENSE) s = s.subtract(bal.get(a.getId()));
        }
        return s;
    }

    private static List<Section> groupSections(List<FinAccount> chart, AccountGroup.Nature nature, Map<String, BigDecimal> cur,
                                               Map<String, BigDecimal> old, boolean compare) {
        List<Section> out = new ArrayList<>();
        for (AccountGroup g : AccountGroup.values()) {
            if (g.nature() != nature) continue;
            List<Row> rows = new ArrayList<>();
            BigDecimal total = BigDecimal.ZERO, pTotal = BigDecimal.ZERO;
            for (FinAccount a : chart) {
                if (a.getGroup() != g) continue;
                BigDecimal c = natural(a, cur.get(a.getId()));
                BigDecimal p = compare ? natural(a, old.get(a.getId())) : null;
                if (c.signum() == 0 && (p == null || p.signum() == 0)) continue;
                rows.add(new Row(a.getId(), a.getCode(), a.getName(), c, p));
                total = total.add(c);
                if (p != null) pTotal = pTotal.add(p);
            }
            if (!rows.isEmpty()) out.add(new Section(g.name(), g.label(), rows, total, compare ? pTotal : null));
        }
        return out;
    }

    private static BigDecimal sum(List<Section> sections, boolean previous) {
        return sections.stream().map(s -> previous ? nz(s.previousTotal()) : s.total()).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    // ------------------------------------------------------------------ cash flow (direct method)
    @Transactional
    public CashFlow cashFlow(LocalDate from, LocalDate to) {
        PeriodDto period = Periods.of(from, to);
        List<FinAccount> chart = accounts.all();
        Set<String> cashIds = chart.stream().filter(a -> a.getGroup().isCash()).map(FinAccount::getId).collect(Collectors.toSet());
        Map<String, BigDecimal> openBal = balancesAsOf(chart, from.minusDays(1));
        BigDecimal opening = cashIds.stream().map(openBal::get).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, List<VoucherLine>> byVoucher = new LinkedHashMap<>();
        for (VoucherLine l : lines.postedLines(FinanceContext.society(), from, to)) {
            byVoucher.computeIfAbsent(l.getVoucher().getId(), k -> new ArrayList<>()).add(l);
        }
        Map<AccountGroup.CashFlow, Map<String, BigDecimal[]>> items = new EnumMap<>(AccountGroup.CashFlow.class);
        BigDecimal net = BigDecimal.ZERO;
        for (List<VoucherLine> vl : byVoucher.values()) {
            BigDecimal cash = BigDecimal.ZERO;
            VoucherLine counter = null;
            for (VoucherLine l : vl) {
                if (cashIds.contains(l.getAccount().getId())) cash = cash.add(l.getDebit()).subtract(l.getCredit());
                else if (counter == null || l.getDebit().add(l.getCredit()).compareTo(counter.getDebit().add(counter.getCredit())) > 0) counter = l;
            }
            if (cash.signum() == 0 || counter == null) continue; // no cash moved, or cash ↔ bank transfer
            AccountGroup.CashFlow cat = counter.getAccount().getGroup().cashFlow();
            String label = counter.getAccount().getName();
            BigDecimal[] io = items.computeIfAbsent(cat, k -> new TreeMap<>()).computeIfAbsent(label, k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
            if (cash.signum() > 0) io[0] = io[0].add(cash);
            else io[1] = io[1].add(cash.negate());
            net = net.add(cash);
        }
        List<CashFlowSection> sections = new ArrayList<>();
        for (AccountGroup.CashFlow cat : List.of(AccountGroup.CashFlow.OPERATING, AccountGroup.CashFlow.INVESTING, AccountGroup.CashFlow.FINANCING)) {
            List<CashFlowItem> list = new ArrayList<>();
            BigDecimal secNet = BigDecimal.ZERO;
            for (var e : items.getOrDefault(cat, Map.of()).entrySet()) {
                BigDecimal n = e.getValue()[0].subtract(e.getValue()[1]);
                list.add(new CashFlowItem(e.getKey(), e.getValue()[0], e.getValue()[1], n));
                secNet = secNet.add(n);
            }
            String label = switch (cat) {
                case OPERATING -> "Operating activities";
                case INVESTING -> "Investing activities";
                default -> "Financing activities";
            };
            sections.add(new CashFlowSection(cat.name(), label, list, secNet));
        }
        Map<String, BigDecimal> closeBal = balancesAsOf(chart, to);
        List<Row> closingRows = chart.stream().filter(a -> cashIds.contains(a.getId()))
                .map(a -> new Row(a.getId(), a.getCode(), a.getName(), closeBal.get(a.getId()), openBal.get(a.getId()))).toList();
        return new CashFlow(period, opening, sections, net, opening.add(net), closingRows);
    }

    // ------------------------------------------------------------------ account ledger
    @Transactional
    public Ledger ledger(String accountId, LocalDate from, LocalDate to) {
        PeriodDto period = Periods.of(from, to);
        FinAccount a = accounts.get(accountId);
        String society = FinanceContext.society();
        BigDecimal opening = a.getOpeningBalance();
        for (VoucherLine l : lines.accountLines(society, a.getId(), EPOCH, from.minusDays(1))) opening = opening.add(l.getDebit()).subtract(l.getCredit());
        List<VoucherLine> inPeriod = lines.accountLines(society, a.getId(), from, to);
        BigDecimal running = opening, dr = BigDecimal.ZERO, cr = BigDecimal.ZERO;
        List<LedgerLine> out = new ArrayList<>();
        for (VoucherLine l : inPeriod) {
            running = running.add(l.getDebit()).subtract(l.getCredit());
            dr = dr.add(l.getDebit());
            cr = cr.add(l.getCredit());
            Voucher v = l.getVoucher();
            String counter = v.getLines().stream().filter(o -> !o.getId().equals(l.getId()) && !o.getAccount().getId().equals(a.getId()))
                    .map(o -> o.getAccount().getName()).distinct().collect(Collectors.joining(", "));
            out.add(new LedgerLine(v.getId(), v.getNumber(), v.getType().name(), v.getDate(), v.getNarration(), counter, l.getDebit(), l.getCredit(), running));
        }
        return new Ledger(a.getId(), a.getCode(), a.getName(), a.getGroup().label(), period, opening, out, dr, cr, running);
    }

    // ------------------------------------------------------------------ periodic (daily / monthly / yearly) summary
    @Transactional
    public PeriodicSummary periodic(LocalDate from, LocalDate to, Periods.Granularity g) {
        PeriodDto period = Periods.of(from, to);
        int fy = settings.entity().getFyStartMonth();
        List<PeriodDto> ranges = Periods.buckets(g, from, to, fy);
        if (ranges.size() > 400) throw new IllegalArgumentException("Too many periods. Choose a coarser view or a shorter range.");
        List<Bucket> buckets = buckets(ranges, from, to);
        Bucket total = buckets.stream().reduce(new Bucket("TOTAL", "Total", from, to, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, 0),
                (a, b) -> new Bucket("TOTAL", "Total", from, to, a.income().add(b.income()), a.expenses().add(b.expenses()), a.net().add(b.net()),
                        a.cashIn().add(b.cashIn()), a.cashOut().add(b.cashOut()), a.salesVouchers() + b.salesVouchers()));
        return new PeriodicSummary(period, g.name(), buckets, total);
    }

    /** Income, expenses, cash in/out and sales vouchers per range, from one pass over the posted lines. */
    List<Bucket> buckets(List<PeriodDto> ranges, LocalDate from, LocalDate to) {
        int n = ranges.size();
        BigDecimal[] inc = new BigDecimal[n], exp = new BigDecimal[n], in = new BigDecimal[n], out = new BigDecimal[n];
        long[] sales = new long[n];
        Arrays.fill(inc, BigDecimal.ZERO);
        Arrays.fill(exp, BigDecimal.ZERO);
        Arrays.fill(in, BigDecimal.ZERO);
        Arrays.fill(out, BigDecimal.ZERO);
        Set<String> countedSales = new HashSet<>();
        for (VoucherLine l : lines.postedLines(FinanceContext.society(), from, to)) {
            int i = indexOf(ranges, l.getVoucher().getDate());
            if (i < 0) continue;
            AccountGroup grp = l.getAccount().getGroup();
            BigDecimal signed = l.getDebit().subtract(l.getCredit());
            if (grp.nature() == AccountGroup.Nature.INCOME) inc[i] = inc[i].subtract(signed);
            else if (grp.nature() == AccountGroup.Nature.EXPENSE) exp[i] = exp[i].add(signed);
            else if (grp.isCash() && l.getVoucher().getType() != Voucher.Type.CONTRA) {
                if (signed.signum() > 0) in[i] = in[i].add(signed);
                else out[i] = out[i].add(signed.negate());
            }
            if (l.getVoucher().getType() == Voucher.Type.SALES && countedSales.add(l.getVoucher().getId())) sales[i]++;
        }
        List<Bucket> result = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            PeriodDto r = ranges.get(i);
            result.add(new Bucket(r.from().toString(), r.label(), r.from(), r.to(), inc[i], exp[i], inc[i].subtract(exp[i]), in[i], out[i], sales[i]));
        }
        return result;
    }

    private static int indexOf(List<PeriodDto> ranges, LocalDate d) {
        for (int i = 0; i < ranges.size(); i++) {
            if (!d.isBefore(ranges.get(i).from()) && !d.isAfter(ranges.get(i).to())) return i;
        }
        return -1;
    }

    // ------------------------------------------------------------------ ageing
    @Transactional
    public Aging receivables(LocalDate asOf) {
        String society = FinanceContext.society();
        List<Invoice> open = invoices.findBySocietyIdAndStatusIn(society, List.of(Invoice.Status.ISSUED, Invoice.Status.PARTIALLY_PAID));
        Aging aging = aging(asOf, open.stream().map(i -> new Doc(i.getParty().getId(), i.getParty().getName(), i.getDueDate(), i.getBalance())).toList());
        FinAccount members = accounts.system(AccountService.MAINT_RECEIVABLE);
        BigDecimal memberDues = balancesAsOf(List.of(members), asOf).get(members.getId());
        return new Aging(asOf, aging.rows(), aging.total(), memberDues);
    }

    @Transactional
    public Aging payables(LocalDate asOf) {
        String society = FinanceContext.society();
        List<Expense> open = expenses.findBySocietyIdAndStatusIn(society, List.of(Expense.Status.UNPAID, Expense.Status.PARTIALLY_PAID));
        return aging(asOf, open.stream().filter(e -> e.getVendor() != null)
                .map(e -> new Doc(e.getVendor().getId(), e.getVendor().getName(), e.getDueDate() == null ? e.getDate() : e.getDueDate(), e.getBalance())).toList());
    }

    record Doc(String partyId, String partyName, LocalDate due, BigDecimal balance) {}

    static Aging aging(LocalDate asOf, List<Doc> docs) {
        Map<String, BigDecimal[]> byParty = new LinkedHashMap<>();
        Map<String, String> names = new HashMap<>();
        Map<String, Integer> counts = new HashMap<>();
        for (Doc d : docs.stream().sorted(Comparator.comparing(Doc::partyName)).toList()) {
            BigDecimal[] b = byParty.computeIfAbsent(d.partyId(), k -> zeros(5));
            names.put(d.partyId(), d.partyName());
            counts.merge(d.partyId(), 1, Integer::sum);
            long late = ChronoUnit.DAYS.between(d.due(), asOf);
            int slot = late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4;
            b[slot] = b[slot].add(d.balance());
        }
        List<AgingRow> rows = new ArrayList<>();
        BigDecimal[] t = zeros(5);
        int docsTotal = 0;
        for (var e : byParty.entrySet()) {
            BigDecimal[] b = e.getValue();
            BigDecimal total = Arrays.stream(b).reduce(BigDecimal.ZERO, BigDecimal::add);
            rows.add(new AgingRow(e.getKey(), names.get(e.getKey()), b[0], b[1], b[2], b[3], b[4], total, counts.get(e.getKey())));
            for (int i = 0; i < 5; i++) t[i] = t[i].add(b[i]);
            docsTotal += counts.get(e.getKey());
        }
        AgingRow total = new AgingRow(null, "Total", t[0], t[1], t[2], t[3], t[4], Arrays.stream(t).reduce(BigDecimal.ZERO, BigDecimal::add), docsTotal);
        return new Aging(asOf, rows, total, null);
    }

    private static BigDecimal[] zeros(int n) {
        BigDecimal[] a = new BigDecimal[n];
        Arrays.fill(a, BigDecimal.ZERO);
        return a;
    }

    // ------------------------------------------------------------------ expense and invoice reports
    @Transactional
    public ExpenseReport expenseReport(LocalDate from, LocalDate to, boolean compare, Periods.Granularity g) {
        PeriodDto period = Periods.of(from, to);
        PeriodDto prev = compare ? Periods.previous(from, to) : null;
        List<FinAccount> chart = accounts.all();
        Map<String, BigDecimal> cur = movement(from, to);
        Map<String, BigDecimal> old = prev == null ? Map.of() : movement(prev.from(), prev.to());
        List<NamedAmount> byCategory = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO, pTotal = BigDecimal.ZERO;
        for (FinAccount a : chart) {
            if (a.getGroup().nature() != AccountGroup.Nature.EXPENSE) continue;
            BigDecimal c = cur.getOrDefault(a.getId(), BigDecimal.ZERO);
            BigDecimal p = compare ? old.getOrDefault(a.getId(), BigDecimal.ZERO) : null;
            if (c.signum() == 0 && (p == null || p.signum() == 0)) continue;
            byCategory.add(new NamedAmount(a.getId(), a.getName(), c, p, 0));
            total = total.add(c);
            if (p != null) pTotal = pTotal.add(p);
        }
        byCategory.sort(Comparator.comparing(NamedAmount::amount).reversed());
        List<Expense> rows = expenses.findBySocietyIdAndDateBetweenOrderByDateDesc(FinanceContext.society(), from, to).stream()
                .filter(e -> e.getStatus() != Expense.Status.CANCELLED).toList();
        Map<String, List<Expense>> byVendorMap = rows.stream().collect(Collectors.groupingBy(e -> e.getVendor() == null ? "" : e.getVendor().getId()));
        List<NamedAmount> byVendor = byVendorMap.entrySet().stream().map(e -> new NamedAmount(e.getKey().isEmpty() ? null : e.getKey(),
                        e.getKey().isEmpty() ? "No vendor (paid directly)" : e.getValue().get(0).getVendor().getName(),
                        e.getValue().stream().map(Expense::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add), null, e.getValue().size()))
                .sorted(Comparator.comparing(NamedAmount::amount).reversed()).toList();
        int fy = settings.entity().getFyStartMonth();
        List<Bucket> series = buckets(Periods.buckets(g, from, to, fy), from, to);
        List<ExpenseDto> list = rows.stream().map(e -> ExpenseService.toDto(e, List.of())).toList();
        return new ExpenseReport(period, prev, total, compare ? pTotal : null, byCategory, byVendor, series, list);
    }

    @Transactional
    public InvoiceReport invoiceReport(LocalDate from, LocalDate to, boolean compare) {
        PeriodDto period = Periods.of(from, to);
        PeriodDto prev = compare ? Periods.previous(from, to) : null;
        String society = FinanceContext.society();
        List<Invoice> rows = invoices.findBySocietyIdAndDateBetweenOrderByDateDesc(society, from, to).stream()
                .filter(i -> i.getStatus() != Invoice.Status.DRAFT && i.getStatus() != Invoice.Status.CANCELLED).toList();
        List<Invoice> prevRows = prev == null ? List.of() : invoices.findBySocietyIdAndDateBetweenOrderByDateDesc(society, prev.from(), prev.to()).stream()
                .filter(i -> i.getStatus() != Invoice.Status.DRAFT && i.getStatus() != Invoice.Status.CANCELLED).toList();
        Function<List<Invoice>, BigDecimal> totalOf = l -> l.stream().map(Invoice::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal received = rows.stream().map(Invoice::getAmountPaid).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal outstanding = rows.stream().map(Invoice::getBalance).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<NamedAmount> byStatus = rows.stream().collect(Collectors.groupingBy(i -> InvoiceService.isOverdue(i) ? "OVERDUE" : i.getStatus().name()))
                .entrySet().stream().map(e -> new NamedAmount(e.getKey(), e.getKey(), totalOf.apply(e.getValue()), null, e.getValue().size()))
                .sorted(Comparator.comparing(NamedAmount::name)).toList();
        List<NamedAmount> byCustomer = rows.stream().collect(Collectors.groupingBy(i -> i.getParty().getId()))
                .entrySet().stream().map(e -> new NamedAmount(e.getKey(), e.getValue().get(0).getParty().getName(), totalOf.apply(e.getValue()),
                        e.getValue().stream().map(Invoice::getBalance).reduce(BigDecimal.ZERO, BigDecimal::add), e.getValue().size()))
                .sorted(Comparator.comparing(NamedAmount::amount).reversed()).toList();
        List<InvoiceDto> list = rows.stream().map(i -> InvoiceService.toDto(i, List.of())).toList();
        return new InvoiceReport(period, prev, rows.size(), prevRows.size(), totalOf.apply(rows), compare ? totalOf.apply(prevRows) : null,
                received, outstanding, byStatus, byCustomer, list);
    }

    // ------------------------------------------------------------------ dashboard
    @Transactional
    public Dashboard dashboard(Periods.Granularity g, LocalDate anchor) {
        FinanceSettings s = settings.entity();
        int fy = s.getFyStartMonth();
        PeriodDto period = Periods.containing(g, anchor, fy);
        PeriodDto prev = Periods.containing(g, switch (g) {
            case DAY -> period.from().minusDays(1);
            case MONTH -> period.from().minusMonths(1);
            case YEAR -> period.from().minusYears(1);
        }, fy);
        List<FinAccount> chart = accounts.all();
        List<Bucket> two = buckets(List.of(prev, period), prev.from(), period.to());
        Bucket p = two.get(0), c = two.get(1);
        Map<String, BigDecimal> balNow = balancesAsOf(chart, period.to());
        Map<String, BigDecimal> balPrev = balancesAsOf(chart, prev.to());
        BigDecimal ar = groupBalance(chart, balNow, EnumSet.of(AccountGroup.SUNDRY_DEBTORS));
        BigDecimal arPrev = groupBalance(chart, balPrev, EnumSet.of(AccountGroup.SUNDRY_DEBTORS));
        BigDecimal ap = groupBalance(chart, balNow, EnumSet.of(AccountGroup.SUNDRY_CREDITORS)).negate();
        BigDecimal apPrev = groupBalance(chart, balPrev, EnumSet.of(AccountGroup.SUNDRY_CREDITORS)).negate();
        BigDecimal cash = groupBalance(chart, balNow, EnumSet.of(AccountGroup.CASH_IN_HAND, AccountGroup.BANK_ACCOUNTS));
        BigDecimal cashPrev = groupBalance(chart, balPrev, EnumSet.of(AccountGroup.CASH_IN_HAND, AccountGroup.BANK_ACCOUNTS));

        Map<String, Kpi> all = new LinkedHashMap<>();
        all.put("REVENUE", kpi("REVENUE", "Total revenue", c.income(), p.income(), "money", true));
        all.put("EXPENSES", kpi("EXPENSES", "Total expenses", c.expenses(), p.expenses(), "money", false));
        all.put("NET_PROFIT", kpi("NET_PROFIT", c.net().signum() < 0 ? "Net loss" : "Net profit", c.net(), p.net(), "money", true));
        all.put("RECEIVABLES", kpi("RECEIVABLES", "Outstanding receivables", ar, arPrev, "money", false));
        all.put("INVOICES", kpi("INVOICES", "Invoices and bills raised", BigDecimal.valueOf(c.salesVouchers()), BigDecimal.valueOf(p.salesVouchers()), "count", true));
        all.put("PAYABLES", kpi("PAYABLES", "Outstanding payables", ap, apPrev, "money", false));
        all.put("CASH_BANK", kpi("CASH_BANK", "Cash and bank", cash, cashPrev, "money", true));
        all.put("COLLECTIONS", kpi("COLLECTIONS", "Money received", c.cashIn(), p.cashIn(), "money", true));

        var config = settings.dashboard(s);
        List<Kpi> kpis = config.kpis().stream().filter(k -> k.visible() && all.containsKey(k.key())).map(k -> all.get(k.key())).toList();
        List<TrendPoint> trend = buckets(Periods.trend(g, period, fy), Periods.trend(g, period, fy).get(0).from(), period.to()).stream()
                .map(b -> new TrendPoint(b.label(), b.from(), b.income(), b.expenses(), b.net())).toList();

        Map<String, BigDecimal> mvNow = movement(period.from(), period.to());
        Map<String, BigDecimal> mvPrev = movement(prev.from(), prev.to());
        List<NamedAmount> breakdown = chart.stream().filter(a -> a.getGroup().nature() == AccountGroup.Nature.EXPENSE)
                .map(a -> new NamedAmount(a.getId(), a.getName(), mvNow.getOrDefault(a.getId(), BigDecimal.ZERO), mvPrev.getOrDefault(a.getId(), BigDecimal.ZERO), 0))
                .filter(n -> n.amount().signum() != 0 || n.previous().signum() != 0)
                .sorted(Comparator.comparing(NamedAmount::amount).reversed()).limit(8).toList();
        AgingRow aging = receivables(LocalDate.now()).total();
        var recent = vouchers.search(FinanceContext.society(), EPOCH, LocalDate.now().plusYears(5), null, false, null,
                org.springframework.data.domain.PageRequest.of(0, 8)).map(PostingService::toDto).getContent();
        return new Dashboard(g.name(), period, prev, kpis, trend, breakdown, aging, recent, config, null);
    }

    private static Kpi kpi(String key, String label, BigDecimal value, BigDecimal previous, String format, boolean higherIsBetter) {
        return new Kpi(key, label, value, previous, change(value, previous), format, higherIsBetter);
    }

    private static BigDecimal groupBalance(List<FinAccount> chart, Map<String, BigDecimal> bal, Set<AccountGroup> groups) {
        return chart.stream().filter(a -> groups.contains(a.getGroup())).map(a -> bal.get(a.getId())).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
