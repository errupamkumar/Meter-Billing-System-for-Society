package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.dto.FinanceDtos.*;
import com.example.metermestrobackend.finance.model.FinAccount;
import com.example.metermestrobackend.finance.model.Voucher;
import com.example.metermestrobackend.finance.model.VoucherLine;
import com.example.metermestrobackend.finance.repository.VoucherRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * The only way money enters the books: builds a balanced voucher, numbers it and saves it.
 * Rules: at least two lines, each line is a debit or a credit (not both, not neither), and total
 * debits equal total credits.
 */
@Service
public class PostingService {

    private static final Map<Voucher.Type, String> PREFIX = Map.of(
            Voucher.Type.JOURNAL, "JV", Voucher.Type.SALES, "SV", Voucher.Type.RECEIPT, "RV",
            Voucher.Type.PURCHASE, "PV", Voucher.Type.PAYMENT, "PY", Voucher.Type.CONTRA, "CV");

    private final VoucherRepository vouchers;
    private final SequenceService sequences;
    private final AccountService accounts;
    private final FinanceSettingsService settings;

    public PostingService(VoucherRepository vouchers, SequenceService sequences, AccountService accounts, FinanceSettingsService settings) {
        this.vouchers = vouchers;
        this.sequences = sequences;
        this.accounts = accounts;
        this.settings = settings;
    }

    /** A line to post. */
    public record Entry(FinAccount account, BigDecimal debit, BigDecimal credit, String partyId, String description) {
        public static Entry dr(FinAccount a, BigDecimal amount, String party, String text) {
            return new Entry(a, amount, BigDecimal.ZERO, party, text);
        }

        public static Entry cr(FinAccount a, BigDecimal amount, String party, String text) {
            return new Entry(a, BigDecimal.ZERO, amount, party, text);
        }
    }

    @Transactional
    public Voucher post(Voucher.Type type, LocalDate date, String narration, String reference,
                        Voucher.Source source, String sourceId, List<Entry> entries) {
        String society = FinanceContext.society();
        List<Entry> kept = entries.stream()
                .map(e -> new Entry(e.account(), FinanceContext.money(e.debit()), FinanceContext.money(e.credit()), e.partyId(), e.description()))
                .filter(e -> e.debit().signum() != 0 || e.credit().signum() != 0)
                .toList();
        if (kept.size() < 2) throw new IllegalArgumentException("A voucher needs at least two lines with amounts.");
        BigDecimal dr = BigDecimal.ZERO, cr = BigDecimal.ZERO;
        for (Entry e : kept) {
            if (e.debit().signum() < 0 || e.credit().signum() < 0) throw new IllegalArgumentException("Amounts cannot be negative.");
            if (e.debit().signum() > 0 && e.credit().signum() > 0) throw new IllegalArgumentException("A line is either a debit or a credit, not both.");
            if (!society.equals(e.account().getSocietyId())) throw new EntityNotFoundException("Account not found");
            dr = dr.add(e.debit());
            cr = cr.add(e.credit());
        }
        if (dr.compareTo(cr) != 0) {
            throw new IllegalArgumentException("Debits (" + dr.toPlainString() + ") and credits (" + cr.toPlainString() + ") must be equal.");
        }
        if (date == null) throw new IllegalArgumentException("Enter the voucher date.");

        Voucher v = new Voucher();
        v.setSocietyId(society);
        v.setType(type);
        v.setDate(date);
        v.setNarration(narration);
        v.setReference(reference);
        v.setSource(source);
        v.setSourceId(sourceId);
        v.setAmount(dr);
        v.setCreatedBy(FinanceContext.userName());
        int fyStart = settings.entity().getFyStartMonth();
        String fy = SequenceService.fyLabel(date, fyStart);
        long n = sequences.next(society, "VOUCHER:" + type.name() + ":" + fy);
        v.setNumber(PREFIX.get(type) + "/" + fy + "/" + SequenceService.pad(n, 4));
        int order = 0;
        for (Entry e : kept) {
            VoucherLine l = new VoucherLine();
            l.setSocietyId(society);
            l.setVoucher(v);
            l.setAccount(e.account());
            l.setDebit(e.debit());
            l.setCredit(e.credit());
            l.setPartyId(e.partyId());
            l.setDescription(e.description());
            l.setLineOrder(order++);
            v.getLines().add(l);
        }
        return vouchers.save(v);
    }

    /** Manual voucher (journal, contra, …) from the voucher entry screen. */
    @Transactional
    public VoucherDto postManual(JournalRequest r) {
        List<Entry> entries = new ArrayList<>();
        for (LineRequest l : r.lines()) {
            FinAccount a = accounts.get(l.accountId());
            if (!a.isActive()) throw new IllegalArgumentException(a.getName() + " is inactive.");
            entries.add(new Entry(a, l.debit(), l.credit(), l.partyId(), l.description()));
        }
        Voucher v = post(r.type(), r.date(), r.narration(), r.reference(), Voucher.Source.MANUAL, null, entries);
        return toDto(v);
    }

    /** Cancels a voucher (it stays visible, marked cancelled, and drops out of every report). */
    @Transactional
    public Voucher cancel(Voucher v, String reason) {
        if (v.getStatus() == Voucher.Status.CANCELLED) return v;
        v.setStatus(Voucher.Status.CANCELLED);
        v.setCancelledAt(LocalDateTime.now());
        v.setCancelReason(reason);
        return vouchers.save(v);
    }

    @Transactional
    public VoucherDto cancelManual(String id, String reason) {
        Voucher v = get(id);
        if (v.getSource() != Voucher.Source.MANUAL) {
            throw new IllegalArgumentException("This voucher was created from " + describe(v.getSource())
                    + ". Cancel it from there so the document and the books stay in step.");
        }
        return toDto(cancel(v, reason));
    }

    @Transactional(readOnly = true)
    public Voucher get(String id) {
        return FinanceContext.owned(vouchers.findById(id).orElseThrow(() -> new EntityNotFoundException("Voucher not found")), "Voucher");
    }

    @Transactional(readOnly = true)
    public Page<VoucherDto> search(LocalDate from, LocalDate to, Voucher.Type type, boolean includeCancelled, String q, int page, int size) {
        String like = q == null || q.isBlank() ? null : "%" + q.trim().toLowerCase() + "%";
        return vouchers.search(FinanceContext.society(), from, to, type, includeCancelled, like, PageRequest.of(page, Math.min(size, 200)))
                .map(PostingService::toDto);
    }

    private static String describe(Voucher.Source s) {
        return switch (s) {
            case INVOICE, INVOICE_RECEIPT -> "an invoice";
            case EXPENSE, EXPENSE_PAYMENT -> "an expense";
            case MAINTENANCE_BILL, MAINTENANCE_PAYMENT -> "society billing (it follows the maintenance bill or payment)";
            case MANUAL -> "voucher entry";
        };
    }

    public static VoucherDto toDto(Voucher v) {
        List<LineDto> lines = v.getLines().stream().map(l -> new LineDto(l.getId(), l.getAccount().getId(), l.getAccount().getCode(),
                l.getAccount().getName(), l.getPartyId(), l.getDebit(), l.getCredit(), l.getDescription())).toList();
        return new VoucherDto(v.getId(), v.getType(), v.getNumber(), v.getDate(), v.getNarration(), v.getReference(), v.getSource(),
                v.getSourceId(), v.getStatus(), v.getAmount(), v.getCreatedBy(), v.getCreatedAt(), v.getCancelReason(), lines);
    }
}
