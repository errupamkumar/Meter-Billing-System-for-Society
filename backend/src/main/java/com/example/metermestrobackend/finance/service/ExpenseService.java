package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.dto.FinanceDtos.ExpenseDto;
import com.example.metermestrobackend.finance.dto.FinanceDtos.ExpenseRequest;
import com.example.metermestrobackend.finance.dto.FinanceDtos.SettleRequest;
import com.example.metermestrobackend.finance.model.*;
import com.example.metermestrobackend.finance.repository.ExpenseRepository;
import com.example.metermestrobackend.finance.repository.SettlementRepository;
import com.example.metermestrobackend.finance.repository.VoucherRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

import static com.example.metermestrobackend.finance.service.FinanceContext.money;

/**
 * Expenses and purchase bills. Paid now: Dr expense (+ input GST), Cr cash/bank.
 * On credit: Dr expense (+ input GST), Cr vendor (payable); paying it later: Dr vendor, Cr cash/bank.
 */
@Service
public class ExpenseService {

    static final Set<AccountGroup> EXPENSE_TARGETS = EnumSet.of(AccountGroup.DIRECT_EXPENSES, AccountGroup.INDIRECT_EXPENSES,
            AccountGroup.FIXED_ASSETS, AccountGroup.CURRENT_ASSETS);
    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private final ExpenseRepository expenses;
    private final SettlementRepository settlements;
    private final VoucherRepository vouchers;
    private final PartyService parties;
    private final AccountService accounts;
    private final PostingService posting;
    private final SequenceService sequences;
    private final FinanceSettingsService settings;
    private final PermissionService perm;

    public ExpenseService(ExpenseRepository expenses, SettlementRepository settlements, VoucherRepository vouchers, PartyService parties,
                          AccountService accounts, PostingService posting, SequenceService sequences, FinanceSettingsService settings,
                          PermissionService perm) {
        this.expenses = expenses;
        this.settlements = settlements;
        this.vouchers = vouchers;
        this.parties = parties;
        this.accounts = accounts;
        this.posting = posting;
        this.sequences = sequences;
        this.settings = settings;
        this.perm = perm;
    }

    @Transactional(readOnly = true)
    public List<ExpenseDto> list(String status, LocalDate from, LocalDate to, String accountId, String vendorId) {
        String society = FinanceContext.society();
        List<Expense> rows = from != null && to != null
                ? expenses.findBySocietyIdAndDateBetweenOrderByDateDesc(society, from, to)
                : expenses.findBySocietyIdOrderByDateDescCreatedAtDesc(society);
        return rows.stream()
                .filter(e -> status == null || status.isBlank() || ("OVERDUE".equals(status) ? isOverdue(e)
                        : "OPEN".equals(status) ? isOpen(e) : e.getStatus().name().equals(status)))
                .filter(e -> accountId == null || accountId.isBlank() || e.getAccount().getId().equals(accountId))
                .filter(e -> vendorId == null || vendorId.isBlank() || (e.getVendor() != null && e.getVendor().getId().equals(vendorId)))
                .map(e -> toDto(e, List.of()))
                .toList();
    }

    @Transactional(readOnly = true)
    public ExpenseDto detail(String id) {
        Expense e = get(id);
        return toDto(e, settlements.findBySocietyIdAndKindAndDocumentIdOrderByDateAsc(e.getSocietyId(), Settlement.Kind.EXPENSE_PAYMENT, e.getId()));
    }

    @Transactional(readOnly = true)
    public Expense get(String id) {
        return FinanceContext.owned(expenses.findById(id).orElseThrow(() -> new EntityNotFoundException("Expense not found")), "Expense");
    }

    @Transactional
    public ExpenseDto create(ExpenseRequest r) {
        perm.require(Permission.EXPENSE_CREATE);
        FinanceSettings s = settings.entity();
        FinAccount account = accounts.require(r.accountId(), EXPENSE_TARGETS, "an expense category");
        Party vendor = r.vendorId() == null || r.vendorId().isBlank() ? null : parties.vendor(r.vendorId());
        boolean paidNow = r.paidFromAccountId() != null && !r.paidFromAccountId().isBlank();
        if (!paidNow && vendor == null) throw new IllegalArgumentException("Choose the vendor this unpaid bill is owed to, or the account it was paid from.");

        BigDecimal amount = money(r.amount());
        BigDecimal tax = amount.multiply(r.taxRate()).divide(HUNDRED, 2, RoundingMode.HALF_UP);
        BigDecimal total = amount.add(tax);
        if (s.getExpenseApprovalLimit().signum() > 0 && total.compareTo(s.getExpenseApprovalLimit()) > 0) {
            perm.require(Permission.EXPENSE_APPROVE);
        }

        Expense e = new Expense();
        e.setSocietyId(FinanceContext.society());
        e.setNumber("EXP/" + SequenceService.fyLabel(r.date(), s.getFyStartMonth()) + "/"
                + SequenceService.pad(sequences.next(e.getSocietyId(), "EXPENSE:" + SequenceService.fyLabel(r.date(), s.getFyStartMonth())), 4));
        e.setDate(r.date());
        e.setAccount(account);
        e.setVendor(vendor);
        e.setDescription(r.description().trim());
        e.setAmount(amount);
        e.setTaxRate(r.taxRate());
        e.setTaxAmount(tax);
        e.setTotal(total);
        e.setReference(r.reference());
        e.setNotes(r.notes());
        e.setCreatedBy(FinanceContext.userName());
        e.setDueDate(paidNow ? null : (r.dueDate() != null ? r.dueDate() : r.date().plusDays(s.getDefaultDueDays())));

        String partyId = vendor == null ? null : vendor.getId();
        List<PostingService.Entry> entries = new ArrayList<>();
        entries.add(PostingService.Entry.dr(account, amount, partyId, e.getDescription()));
        if (tax.signum() > 0) entries.add(PostingService.Entry.dr(accounts.system(AccountService.INPUT_GST), tax, null, "GST on " + e.getNumber()));
        String narration = e.getDescription() + (vendor == null ? "" : " · " + vendor.getName());
        Voucher v;
        FinAccount paidFrom = null;
        if (paidNow) {
            paidFrom = accounts.require(r.paidFromAccountId(), InvoiceService.CASH_OR_BANK, "the account it was paid from");
            entries.add(PostingService.Entry.cr(paidFrom, total, null, null));
            v = posting.post(Voucher.Type.PAYMENT, r.date(), narration, r.reference(), Voucher.Source.EXPENSE, null, entries);
            e.setAmountPaid(total);
            e.setStatus(Expense.Status.PAID);
        } else {
            entries.add(PostingService.Entry.cr(accounts.system(AccountService.CREDITORS), total, partyId, vendor.getName()));
            v = posting.post(Voucher.Type.PURCHASE, r.date(), narration, r.reference(), Voucher.Source.EXPENSE, null, entries);
            e.setStatus(Expense.Status.UNPAID);
        }
        e.setVoucherId(v.getId());
        e = expenses.save(e);
        v.setSourceId(e.getId());
        vouchers.save(v);
        if (paidFrom != null) saveSettlement(e, r.date(), total, paidFrom, null, r.reference(), v.getId());
        return detail(e.getId());
    }

    @Transactional
    public ExpenseDto pay(String id, SettleRequest r) {
        perm.require(Permission.PAYMENT_RECORD);
        Expense e = get(id);
        if (!isOpen(e)) throw new IllegalStateException("Only unpaid expenses can be paid.");
        BigDecimal amount = money(r.amount());
        if (amount.compareTo(e.getBalance()) > 0) throw new IllegalArgumentException("The amount is more than the balance of " + e.getBalance().toPlainString() + ".");
        if (r.date().isBefore(e.getDate())) throw new IllegalArgumentException("A payment cannot be dated before the expense.");
        FinAccount from = accounts.require(r.accountId(), InvoiceService.CASH_OR_BANK, "the account it was paid from");
        Voucher v = posting.post(Voucher.Type.PAYMENT, r.date(), "Payment to " + e.getVendor().getName() + " for " + e.getNumber(), r.reference(),
                Voucher.Source.EXPENSE_PAYMENT, e.getId(), List.of(
                        PostingService.Entry.dr(accounts.system(AccountService.CREDITORS), amount, e.getVendor().getId(), e.getVendor().getName()),
                        PostingService.Entry.cr(from, amount, null, r.mode())));
        saveSettlement(e, r.date(), amount, from, r.mode(), r.reference(), v.getId());
        e.setAmountPaid(e.getAmountPaid().add(amount));
        e.setStatus(e.getBalance().signum() == 0 ? Expense.Status.PAID : Expense.Status.PARTIALLY_PAID);
        expenses.save(e);
        return detail(id);
    }

    @Transactional
    public ExpenseDto cancel(String id, String reason) {
        perm.require(Permission.EXPENSE_APPROVE);
        Expense e = get(id);
        if (e.getStatus() == Expense.Status.CANCELLED) return detail(id);
        if (e.getVoucherId() != null) vouchers.findById(e.getVoucherId()).ifPresent(v -> posting.cancel(v, reason));
        for (Settlement s : settlements.findBySocietyIdAndKindAndDocumentIdOrderByDateAsc(e.getSocietyId(), Settlement.Kind.EXPENSE_PAYMENT, e.getId())) {
            if (s.getVoucherId() != null) vouchers.findById(s.getVoucherId()).ifPresent(v -> posting.cancel(v, reason));
        }
        e.setStatus(Expense.Status.CANCELLED);
        expenses.save(e);
        return detail(id);
    }

    private void saveSettlement(Expense e, LocalDate date, BigDecimal amount, FinAccount account, String mode, String reference, String voucherId) {
        Settlement s = new Settlement();
        s.setSocietyId(e.getSocietyId());
        s.setKind(Settlement.Kind.EXPENSE_PAYMENT);
        s.setDocumentId(e.getId());
        s.setDate(date);
        s.setAmount(amount);
        s.setAccount(account);
        s.setMode(mode);
        s.setReference(reference);
        s.setVoucherId(voucherId);
        s.setCreatedBy(FinanceContext.userName());
        settlements.save(s);
    }

    static boolean isOpen(Expense e) {
        return e.getStatus() == Expense.Status.UNPAID || e.getStatus() == Expense.Status.PARTIALLY_PAID;
    }

    static boolean isOverdue(Expense e) {
        return isOpen(e) && e.getDueDate() != null && e.getDueDate().isBefore(LocalDate.now());
    }

    public static ExpenseDto toDto(Expense e, List<Settlement> payments) {
        return new ExpenseDto(e.getId(), e.getNumber(), e.getDate(), e.getDueDate(), e.getAccount().getId(), e.getAccount().getName(),
                e.getVendor() == null ? null : e.getVendor().getId(), e.getVendor() == null ? null : e.getVendor().getName(),
                e.getDescription(), e.getAmount(), e.getTaxRate(), e.getTaxAmount(), e.getTotal(), e.getAmountPaid(), e.getBalance(),
                e.getStatus().name(), e.getReference(), e.getNotes(), e.getVoucherId(), e.getCreatedBy(), e.getCreatedAt(), isOverdue(e),
                payments.stream().map(InvoiceService::toDto).toList());
    }
}
