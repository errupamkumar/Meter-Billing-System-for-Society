package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.dto.FinanceDtos.*;
import com.example.metermestrobackend.finance.model.*;
import com.example.metermestrobackend.finance.repository.InvoiceRepository;
import com.example.metermestrobackend.finance.repository.SettlementRepository;
import com.example.metermestrobackend.finance.repository.VoucherRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

import static com.example.metermestrobackend.finance.service.FinanceContext.money;

/**
 * Sales invoices. Draft → issued (posts a sales voucher: Dr customer, Cr income, Cr output GST)
 * → receipts (each posts a receipt voucher: Dr cash/bank, Cr customer) → paid.
 */
@Service
public class InvoiceService {

    static final Set<AccountGroup> INCOME = EnumSet.of(AccountGroup.DIRECT_INCOME, AccountGroup.INDIRECT_INCOME);
    static final Set<AccountGroup> CASH_OR_BANK = EnumSet.of(AccountGroup.CASH_IN_HAND, AccountGroup.BANK_ACCOUNTS);
    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private final InvoiceRepository invoices;
    private final SettlementRepository settlements;
    private final VoucherRepository vouchers;
    private final PartyService parties;
    private final AccountService accounts;
    private final PostingService posting;
    private final FinanceSettingsService settings;
    private final SequenceService sequences;
    private final PermissionService perm;

    public InvoiceService(InvoiceRepository invoices, SettlementRepository settlements, VoucherRepository vouchers, PartyService parties,
                          AccountService accounts, PostingService posting, FinanceSettingsService settings, SequenceService sequences,
                          PermissionService perm) {
        this.invoices = invoices;
        this.settlements = settlements;
        this.vouchers = vouchers;
        this.parties = parties;
        this.accounts = accounts;
        this.posting = posting;
        this.settings = settings;
        this.sequences = sequences;
        this.perm = perm;
    }

    @Transactional(readOnly = true)
    public List<InvoiceDto> list(String status, LocalDate from, LocalDate to, String partyId) {
        String society = FinanceContext.society();
        List<Invoice> rows = from != null && to != null
                ? invoices.findBySocietyIdAndDateBetweenOrderByDateDesc(society, from, to)
                : invoices.findBySocietyIdOrderByDateDescCreatedAtDesc(society);
        return rows.stream()
                .filter(i -> status == null || status.isBlank() || matchesStatus(i, status))
                .filter(i -> partyId == null || partyId.isBlank() || i.getParty().getId().equals(partyId))
                .map(i -> toDto(i, List.of()))
                .toList();
    }

    private static boolean matchesStatus(Invoice i, String status) {
        if ("OVERDUE".equals(status)) return isOverdue(i);
        if ("OPEN".equals(status)) return i.getStatus() == Invoice.Status.ISSUED || i.getStatus() == Invoice.Status.PARTIALLY_PAID;
        return i.getStatus().name().equals(status);
    }

    @Transactional(readOnly = true)
    public InvoiceDto detail(String id) {
        Invoice i = get(id);
        return toDto(i, settlements.findBySocietyIdAndKindAndDocumentIdOrderByDateAsc(i.getSocietyId(), Settlement.Kind.INVOICE_RECEIPT, i.getId()));
    }

    @Transactional(readOnly = true)
    public Invoice get(String id) {
        return FinanceContext.owned(invoices.findById(id).orElseThrow(() -> new EntityNotFoundException("Invoice not found")), "Invoice");
    }

    @Transactional
    public InvoiceDto create(InvoiceRequest r) {
        perm.require(Permission.INVOICE_CREATE);
        if (r.issue()) requireIssueRight();
        Invoice i = new Invoice();
        i.setSocietyId(FinanceContext.society());
        i.setNumber("DRAFT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        i.setCreatedBy(FinanceContext.userName());
        apply(i, r);
        i = invoices.save(i);
        if (r.issue()) issue(i);
        return detail(i.getId());
    }

    @Transactional
    public InvoiceDto update(String id, InvoiceRequest r) {
        perm.require(Permission.INVOICE_CREATE);
        Invoice i = get(id);
        if (i.getStatus() != Invoice.Status.DRAFT) throw new IllegalStateException("Only draft invoices can be edited. Cancel the invoice and raise a new one.");
        if (r.issue()) requireIssueRight();
        apply(i, r);
        i = invoices.save(i);
        if (r.issue()) issue(i);
        return detail(i.getId());
    }

    @Transactional
    public void deleteDraft(String id) {
        perm.require(Permission.INVOICE_CREATE);
        Invoice i = get(id);
        if (i.getStatus() != Invoice.Status.DRAFT) throw new IllegalStateException("Only drafts can be deleted. Cancel issued invoices instead.");
        invoices.delete(i);
    }

    @Transactional
    public InvoiceDto issue(String id) {
        Invoice i = get(id);
        issue(i);
        return detail(i.getId());
    }

    /** Issuing needs INVOICE_APPROVE when the approval workflow is on, otherwise INVOICE_CREATE. */
    private void requireIssueRight() {
        perm.require(settings.entity().isInvoiceApprovalRequired() ? Permission.INVOICE_APPROVE : Permission.INVOICE_CREATE);
    }

    private void issue(Invoice i) {
        FinanceSettings s = settings.entity();
        requireIssueRight();
        if (i.getStatus() != Invoice.Status.DRAFT) throw new IllegalStateException("Invoice " + i.getNumber() + " is already issued.");
        if (i.getTotal().signum() <= 0) throw new IllegalArgumentException("The invoice total must be more than zero.");
        validateCustomFields(s, FinanceSettingsService.readMap(i.getCustomFields()));
        long n = sequences.next(i.getSocietyId(), FinanceSettingsService.invoiceSeries(s, i.getDate()));
        i.setNumber(FinanceSettingsService.formatInvoiceNumber(s, i.getDate(), n));

        String party = i.getParty().getId();
        List<PostingService.Entry> entries = new ArrayList<>();
        entries.add(PostingService.Entry.dr(accounts.system(AccountService.DEBTORS), i.getTotal(), party, i.getParty().getName()));
        Map<FinAccount, BigDecimal> byAccount = new LinkedHashMap<>();
        for (InvoiceLine l : i.getLines()) byAccount.merge(l.getAccount(), l.getAmount(), BigDecimal::add);
        byAccount.forEach((a, amt) -> entries.add(PostingService.Entry.cr(a, amt, party, null)));
        if (i.getTaxTotal().signum() > 0) entries.add(PostingService.Entry.cr(accounts.system(AccountService.OUTPUT_GST), i.getTaxTotal(), null, "GST on " + i.getNumber()));
        Voucher v = posting.post(Voucher.Type.SALES, i.getDate(), "Invoice " + i.getNumber() + " to " + i.getParty().getName(), i.getNumber(),
                Voucher.Source.INVOICE, i.getId(), entries);
        i.setVoucherId(v.getId());
        i.setStatus(Invoice.Status.ISSUED);
        i.setIssuedBy(FinanceContext.userName());
        invoices.save(i);
    }

    @Transactional
    public InvoiceDto receive(String id, SettleRequest r) {
        perm.require(Permission.PAYMENT_RECORD);
        Invoice i = get(id);
        if (i.getStatus() != Invoice.Status.ISSUED && i.getStatus() != Invoice.Status.PARTIALLY_PAID) {
            throw new IllegalStateException("Only issued, unpaid invoices can receive payments.");
        }
        BigDecimal amount = money(r.amount());
        if (amount.compareTo(i.getBalance()) > 0) {
            throw new IllegalArgumentException("The amount is more than the balance of " + i.getBalance().toPlainString() + ".");
        }
        if (r.date().isBefore(i.getDate())) throw new IllegalArgumentException("A receipt cannot be dated before its invoice.");
        FinAccount into = accounts.require(r.accountId(), CASH_OR_BANK, "the account the money was received into");
        Voucher v = posting.post(Voucher.Type.RECEIPT, r.date(), "Receipt against " + i.getNumber() + " from " + i.getParty().getName(),
                r.reference(), Voucher.Source.INVOICE_RECEIPT, i.getId(), List.of(
                        PostingService.Entry.dr(into, amount, null, r.mode()),
                        PostingService.Entry.cr(accounts.system(AccountService.DEBTORS), amount, i.getParty().getId(), i.getParty().getName())));
        Settlement s = new Settlement();
        s.setSocietyId(i.getSocietyId());
        s.setKind(Settlement.Kind.INVOICE_RECEIPT);
        s.setDocumentId(i.getId());
        s.setDate(r.date());
        s.setAmount(amount);
        s.setAccount(into);
        s.setMode(r.mode());
        s.setReference(r.reference());
        s.setVoucherId(v.getId());
        s.setCreatedBy(FinanceContext.userName());
        settlements.save(s);
        i.setAmountPaid(i.getAmountPaid().add(amount));
        i.setStatus(i.getBalance().signum() == 0 ? Invoice.Status.PAID : Invoice.Status.PARTIALLY_PAID);
        invoices.save(i);
        return detail(i.getId());
    }

    @Transactional
    public InvoiceDto cancel(String id, String reason) {
        perm.require(Permission.INVOICE_APPROVE);
        Invoice i = get(id);
        if (i.getStatus() == Invoice.Status.CANCELLED) return detail(id);
        if (i.getAmountPaid().signum() > 0) {
            throw new IllegalStateException("This invoice has receipts. Post a credit note (journal voucher) instead of cancelling it.");
        }
        if (i.getVoucherId() != null) {
            vouchers.findById(i.getVoucherId()).ifPresent(v -> posting.cancel(v, reason));
        }
        i.setStatus(Invoice.Status.CANCELLED);
        invoices.save(i);
        return detail(id);
    }

    // ------------------------------------------------------------------ helpers
    private void apply(Invoice i, InvoiceRequest r) {
        FinanceSettings s = settings.entity();
        i.setParty(parties.customer(r.partyId()));
        i.setDate(r.date());
        LocalDate due = r.dueDate() != null ? r.dueDate() : r.date().plusDays(s.getDefaultDueDays());
        if (due.isBefore(r.date())) throw new IllegalArgumentException("The due date cannot be before the invoice date.");
        i.setDueDate(due);
        i.setInterState(r.interState());
        i.setNotes(r.notes());
        Map<String, String> custom = new LinkedHashMap<>();
        if (r.customFields() != null) r.customFields().forEach((k, v) -> { if (v != null && !v.isBlank()) custom.put(k, v.trim()); });
        if (r.issue()) validateCustomFields(s, custom);
        i.setCustomFields(FinanceSettingsService.writeMap(custom));

        i.getLines().clear();
        FinAccount defaultIncome = accounts.system(AccountService.SALES);
        BigDecimal subtotal = BigDecimal.ZERO, tax = BigDecimal.ZERO;
        int order = 0;
        for (InvoiceLineRequest lr : r.lines()) {
            InvoiceLine l = new InvoiceLine();
            l.setSocietyId(i.getSocietyId());
            l.setInvoice(i);
            l.setDescription(lr.description().trim());
            l.setHsnSac(lr.hsnSac());
            l.setAccount(lr.accountId() == null || lr.accountId().isBlank() ? defaultIncome : accounts.require(lr.accountId(), INCOME, "an income account"));
            l.setQuantity(lr.quantity());
            l.setRate(money(lr.rate()));
            l.setTaxRate(lr.taxRate());
            BigDecimal amount = money(lr.quantity().multiply(lr.rate()));
            BigDecimal lineTax = amount.multiply(lr.taxRate()).divide(HUNDRED, 2, RoundingMode.HALF_UP);
            l.setAmount(amount);
            l.setTaxAmount(lineTax);
            l.setLineOrder(order++);
            i.getLines().add(l);
            subtotal = subtotal.add(amount);
            tax = tax.add(lineTax);
        }
        i.setSubtotal(subtotal);
        i.setTaxTotal(tax);
        i.setRoundOff(BigDecimal.ZERO);
        i.setTotal(subtotal.add(tax));
    }

    private void validateCustomFields(FinanceSettings s, Map<String, String> values) {
        for (CustomField f : settings.customFields(s)) {
            if (f.required() && (values.get(f.key()) == null || values.get(f.key()).isBlank())) {
                throw new IllegalArgumentException("Fill in " + f.label() + " before issuing the invoice.");
            }
        }
    }

    static boolean isOverdue(Invoice i) {
        return (i.getStatus() == Invoice.Status.ISSUED || i.getStatus() == Invoice.Status.PARTIALLY_PAID) && i.getDueDate().isBefore(LocalDate.now());
    }

    static SettlementDto toDto(Settlement s) {
        return new SettlementDto(s.getId(), s.getDate(), s.getAmount(), s.getAccount().getId(), s.getAccount().getName(), s.getMode(),
                s.getReference(), s.getVoucherId(), s.getCreatedBy());
    }

    public static InvoiceDto toDto(Invoice i, List<Settlement> receipts) {
        BigDecimal cgst = BigDecimal.ZERO, sgst = BigDecimal.ZERO, igst = BigDecimal.ZERO;
        if (i.isInterState()) igst = i.getTaxTotal();
        else {
            cgst = i.getTaxTotal().divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
            sgst = i.getTaxTotal().subtract(cgst);
        }
        List<InvoiceLineDto> lines = i.getLines().stream().map(l -> new InvoiceLineDto(l.getId(), l.getDescription(), l.getHsnSac(),
                l.getAccount().getId(), l.getAccount().getName(), l.getQuantity(), l.getRate(), l.getTaxRate(), l.getAmount(), l.getTaxAmount())).toList();
        return new InvoiceDto(i.getId(), i.getNumber(), PartyService.toDto(i.getParty(), BigDecimal.ZERO, BigDecimal.ZERO), i.getDate(), i.getDueDate(),
                i.getStatus().name(), i.isInterState(), i.getSubtotal(), i.getTaxTotal(), cgst, sgst, igst, i.getRoundOff(), i.getTotal(),
                i.getAmountPaid(), i.getBalance(), i.getNotes(), FinanceSettingsService.readMap(i.getCustomFields()), i.getVoucherId(),
                i.getCreatedBy(), i.getIssuedBy(), i.getCreatedAt(), isOverdue(i), lines, receipts.stream().map(InvoiceService::toDto).toList());
    }
}
