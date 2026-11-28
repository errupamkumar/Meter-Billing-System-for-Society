package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.dto.FinanceDtos.AccountDto;
import com.example.metermestrobackend.finance.dto.FinanceDtos.AccountRequest;
import com.example.metermestrobackend.finance.dto.FinanceDtos.GroupInfo;
import com.example.metermestrobackend.finance.model.AccountGroup;
import com.example.metermestrobackend.finance.model.FinAccount;
import com.example.metermestrobackend.finance.repository.FinAccountRepository;
import com.example.metermestrobackend.finance.repository.VoucherLineRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

import static com.example.metermestrobackend.finance.model.AccountGroup.*;

/** Chart of accounts: a ready-made, Tally-style chart for housing societies plus custom accounts. */
@Service
public class AccountService {

    /** System keys the module posts to automatically. */
    public static final String CASH = "CASH", BANK = "BANK", DEBTORS = "DEBTORS", CREDITORS = "CREDITORS",
            OUTPUT_GST = "OUTPUT_GST", INPUT_GST = "INPUT_GST", MAINT_RECEIVABLE = "MAINT_RECEIVABLE",
            MAINT_INCOME = "MAINT_INCOME", LATE_FEE_INCOME = "LATE_FEE_INCOME", SALES = "SALES",
            GENERAL_EXPENSE = "GENERAL_EXPENSE", ROUND_OFF = "ROUND_OFF", CAPITAL = "CAPITAL";

    private record Seed(String code, String name, AccountGroup group, String key) {}

    private static final List<Seed> DEFAULT_CHART = List.of(
            new Seed("1000", "Society corpus fund", CAPITAL_ACCOUNT, CAPITAL),
            new Seed("1100", "Sinking fund", RESERVES_AND_SURPLUS, null),
            new Seed("1200", "Repairs fund", RESERVES_AND_SURPLUS, null),
            new Seed("2000", "Sundry creditors (vendors)", SUNDRY_CREDITORS, CREDITORS),
            new Seed("2100", "Output GST", DUTIES_AND_TAXES, OUTPUT_GST),
            new Seed("2110", "TDS payable", DUTIES_AND_TAXES, null),
            new Seed("2200", "Advances from members", CURRENT_LIABILITIES, null),
            new Seed("2300", "Security deposits received", CURRENT_LIABILITIES, null),
            new Seed("3000", "Cash in hand", CASH_IN_HAND, CASH),
            new Seed("3100", "Bank account", BANK_ACCOUNTS, BANK),
            new Seed("3200", "Sundry debtors (customers)", SUNDRY_DEBTORS, DEBTORS),
            new Seed("3210", "Maintenance receivable (members)", SUNDRY_DEBTORS, MAINT_RECEIVABLE),
            new Seed("3300", "Input GST", CURRENT_ASSETS, INPUT_GST),
            new Seed("3310", "Prepaid expenses", CURRENT_ASSETS, null),
            new Seed("3400", "Furniture and equipment", FIXED_ASSETS, null),
            new Seed("3410", "Lifts, pumps and generators", FIXED_ASSETS, null),
            new Seed("3500", "Fixed deposits", INVESTMENTS, null),
            new Seed("4000", "Maintenance charges", DIRECT_INCOME, MAINT_INCOME),
            new Seed("4010", "Late payment charges", INDIRECT_INCOME, LATE_FEE_INCOME),
            new Seed("4100", "Hall and amenity hire", DIRECT_INCOME, SALES),
            new Seed("4110", "Parking charges", DIRECT_INCOME, null),
            new Seed("4200", "Interest income", INDIRECT_INCOME, null),
            new Seed("4300", "Other income", INDIRECT_INCOME, null),
            new Seed("5000", "Electricity (common areas)", DIRECT_EXPENSES, null),
            new Seed("5010", "Water charges", DIRECT_EXPENSES, null),
            new Seed("5100", "Security services", DIRECT_EXPENSES, null),
            new Seed("5110", "Housekeeping", DIRECT_EXPENSES, null),
            new Seed("5120", "Lift and generator maintenance", DIRECT_EXPENSES, null),
            new Seed("5200", "Repairs and maintenance", INDIRECT_EXPENSES, null),
            new Seed("5300", "Salaries and wages", INDIRECT_EXPENSES, null),
            new Seed("5400", "Office and administration", INDIRECT_EXPENSES, GENERAL_EXPENSE),
            new Seed("5410", "Insurance", INDIRECT_EXPENSES, null),
            new Seed("5500", "Bank charges", INDIRECT_EXPENSES, null),
            new Seed("5900", "Round off", INDIRECT_EXPENSES, ROUND_OFF));

    private final FinAccountRepository repository;
    private final VoucherLineRepository lines;

    public AccountService(FinAccountRepository repository, VoucherLineRepository lines) {
        this.repository = repository;
        this.lines = lines;
    }

    /** Creates the default chart the first time a society opens the finance module. */
    @Transactional
    public void ensureChart() {
        String society = FinanceContext.society();
        if (repository.countBySocietyId(society) > 0) return;
        for (Seed s : DEFAULT_CHART) {
            FinAccount a = new FinAccount();
            a.setSocietyId(society);
            a.setCode(s.code());
            a.setName(s.name());
            a.setGroup(s.group());
            a.setSystemKey(s.key());
            repository.save(a);
        }
        repository.flush();
    }

    @Transactional
    public List<FinAccount> all() {
        ensureChart();
        return repository.findBySocietyIdOrderByCodeAsc(FinanceContext.society());
    }

    @Transactional
    public FinAccount system(String key) {
        ensureChart();
        return repository.findBySocietyIdAndSystemKey(FinanceContext.society(), key)
                .orElseThrow(() -> new IllegalStateException("The " + key.toLowerCase().replace('_', ' ') + " account is missing from the chart of accounts."));
    }

    @Transactional(readOnly = true)
    public FinAccount get(String id) {
        if (id == null) throw new IllegalArgumentException("Choose an account.");
        return FinanceContext.owned(repository.findById(id).orElseThrow(() -> new EntityNotFoundException("Account not found")), "Account");
    }

    /** An active account from the given groups (used to validate what a form may post to). */
    @Transactional(readOnly = true)
    public FinAccount require(String id, Set<AccountGroup> allowed, String what) {
        FinAccount a = get(id);
        if (!a.isActive()) throw new IllegalArgumentException(a.getName() + " is inactive.");
        if (allowed != null && !allowed.contains(a.getGroup())) {
            throw new IllegalArgumentException(a.getName() + " cannot be used as " + what + ".");
        }
        return a;
    }

    @Transactional
    public List<AccountDto> list() {
        List<FinAccount> accounts = all();
        Map<String, BigDecimal> movement = new HashMap<>();
        for (var t : lines.totalsByAccount(FinanceContext.society(), LocalDate.of(1900, 1, 1), LocalDate.now().plusYears(50))) {
            movement.put(t.getAccountId(), t.getDebit().subtract(t.getCredit()));
        }
        return accounts.stream().map(a -> toDto(a, a.getOpeningBalance().add(movement.getOrDefault(a.getId(), BigDecimal.ZERO)))).toList();
    }

    @Transactional
    public AccountDto create(AccountRequest r) {
        ensureChart();
        String society = FinanceContext.society();
        String code = r.code().trim();
        if (repository.existsBySocietyIdAndCode(society, code)) throw new IllegalArgumentException("Account code " + code + " is already used.");
        FinAccount a = new FinAccount();
        a.setSocietyId(society);
        apply(a, r, code);
        return toDto(repository.save(a), a.getOpeningBalance());
    }

    @Transactional
    public AccountDto update(String id, AccountRequest r) {
        FinAccount a = get(id);
        String code = r.code().trim();
        if (!code.equals(a.getCode()) && repository.existsBySocietyIdAndCode(a.getSocietyId(), code)) {
            throw new IllegalArgumentException("Account code " + code + " is already used.");
        }
        if (a.isSystem() && r.group() != a.getGroup()) {
            throw new IllegalArgumentException(a.getName() + " is used by automatic postings; its group cannot change.");
        }
        if (a.isSystem() && Boolean.FALSE.equals(r.active())) {
            throw new IllegalArgumentException(a.getName() + " is used by automatic postings and must stay active.");
        }
        apply(a, r, code);
        return toDto(repository.save(a), null);
    }

    @Transactional
    public void delete(String id) {
        FinAccount a = get(id);
        if (a.isSystem()) throw new IllegalArgumentException(a.getName() + " is used by automatic postings and cannot be deleted.");
        if (lines.countByAccount(a.getSocietyId(), a.getId()) > 0) {
            throw new IllegalStateException(a.getName() + " has entries. Mark it inactive instead.");
        }
        repository.delete(a);
    }

    private static void apply(FinAccount a, AccountRequest r, String code) {
        a.setCode(code);
        a.setName(r.name().trim());
        a.setGroup(r.group());
        a.setOpeningBalance(FinanceContext.money(r.openingBalance()));
        if (r.active() != null) a.setActive(r.active());
        a.setDescription(r.description());
    }

    public static AccountDto toDto(FinAccount a, BigDecimal balance) {
        return new AccountDto(a.getId(), a.getCode(), a.getName(), a.getGroup(), a.getGroup().label(), a.getGroup().nature().name(),
                a.getSystemKey(), a.isSystem(), a.isActive(), a.getOpeningBalance(), balance, a.getDescription());
    }

    public static List<GroupInfo> groups() {
        return Arrays.stream(AccountGroup.values()).map(g -> new GroupInfo(g.name(), g.label(), g.nature().name())).toList();
    }
}
