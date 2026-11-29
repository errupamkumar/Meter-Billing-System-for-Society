package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.model.FinAccount;
import com.example.metermestrobackend.finance.model.Voucher;
import com.example.metermestrobackend.finance.repository.VoucherRepository;
import com.example.metermestrobackend.model.Bill;
import com.example.metermestrobackend.model.Payment;
import com.example.metermestrobackend.repository.BillRepository;
import com.example.metermestrobackend.repository.PaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Brings society maintenance billing into the books without touching the billing code:
 * each maintenance bill becomes a sales voucher (Dr members' receivable; Cr maintenance income,
 * late payment charges and output GST) and each payment a receipt voucher (Dr cash or bank;
 * Cr members' receivable). Posting is idempotent (keyed by bill / payment id); a bill whose amount
 * changed (regenerated) is re-posted, and a cancelled bill's voucher is cancelled.
 */
@Service
public class MaintenanceSyncService {

    public record SyncResult(int billsPosted, int billsReposted, int billsCancelled, int paymentsPosted) {
        public int total() {
            return billsPosted + billsReposted + billsCancelled + paymentsPosted;
        }
    }

    private static final Set<Bill.BillStatus> NOT_POSTED = EnumSet.of(Bill.BillStatus.DRAFT, Bill.BillStatus.CANCELLED);
    private static final long THROTTLE_SECONDS = 60;

    private final BillRepository bills;
    private final PaymentRepository payments;
    private final VoucherRepository vouchers;
    private final PostingService posting;
    private final AccountService accounts;
    private final FinanceSettingsService settings;
    private final Map<String, Instant> lastRun = new ConcurrentHashMap<>();

    public MaintenanceSyncService(BillRepository bills, PaymentRepository payments, VoucherRepository vouchers, PostingService posting,
                                  AccountService accounts, FinanceSettingsService settings) {
        this.bills = bills;
        this.payments = payments;
        this.vouchers = vouchers;
        this.posting = posting;
        this.accounts = accounts;
        this.settings = settings;
    }

    /** Runs the sync at most once a minute per society, when automatic sync is on. */
    @Transactional
    public void syncIfDue() {
        String society = FinanceContext.society();
        if (!settings.entity().isSyncMaintenance()) return;
        Instant last = lastRun.get(society);
        if (last != null && last.isAfter(Instant.now().minusSeconds(THROTTLE_SECONDS))) return;
        sync();
    }

    @Transactional
    public SyncResult sync() {
        String society = FinanceContext.society();
        lastRun.put(society, Instant.now());
        accounts.ensureChart();
        int posted = 0, reposted = 0, cancelled = 0, paid = 0;

        Map<String, Voucher> billVouchers = new HashMap<>();
        for (Voucher v : vouchers.findBySocietyIdAndSourceAndStatus(society, Voucher.Source.MAINTENANCE_BILL, Voucher.Status.POSTED)) {
            billVouchers.put(v.getSourceId(), v);
        }
        for (Bill b : bills.findAll()) {
            if (!society.equals(b.getSocietyId())) continue;
            Voucher existing = billVouchers.get(b.getId());
            BigDecimal amount = billAmount(b);
            boolean shouldPost = !NOT_POSTED.contains(b.getStatus()) && amount.signum() > 0;
            if (existing != null) {
                boolean unchanged = shouldPost && existing.getAmount().compareTo(amount) == 0 && existing.getDate().equals(b.getBillDate());
                if (unchanged) continue;
                posting.cancel(existing, shouldPost ? "Bill " + b.getBillNumber() + " was regenerated" : "Bill " + b.getBillNumber() + " is no longer billed");
                if (shouldPost) {
                    postBill(b, amount);
                    reposted++;
                } else {
                    cancelled++;
                }
            } else if (shouldPost) {
                postBill(b, amount);
                posted++;
            }
        }

        Set<String> paidAlready = new HashSet<>();
        for (Voucher v : vouchers.findBySocietyIdAndSourceAndStatus(society, Voucher.Source.MAINTENANCE_PAYMENT, Voucher.Status.POSTED)) {
            paidAlready.add(v.getSourceId());
        }
        for (Payment p : payments.findAll()) {
            if (!society.equals(p.getSocietyId()) || paidAlready.contains(p.getId())) continue;
            if (p.getAmountPaid() == null || p.getAmountPaid().signum() <= 0) continue;
            postPayment(p);
            paid++;
        }
        return new SyncResult(posted, reposted, cancelled, paid);
    }

    /** What the bill adds to the member's dues this period: current charges, interest and any round-off. */
    static BigDecimal billAmount(Bill b) {
        return nz(b.getCurrentCharges()).add(nz(b.getDelayedPaymentCharges())).add(nz(b.getRoundOff())).setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private void postBill(Bill b, BigDecimal amount) {
        BigDecimal gst = nz(b.getTotalGstAmount());
        BigDecimal late = nz(b.getDelayedPaymentCharges());
        BigDecimal roundOff = nz(b.getRoundOff());
        BigDecimal income = amount.subtract(gst).subtract(late).subtract(roundOff);
        String unit = b.getUnit() == null ? "" : b.getUnit().getNumber();
        List<PostingService.Entry> entries = new ArrayList<>();
        entries.add(PostingService.Entry.dr(accounts.system(AccountService.MAINT_RECEIVABLE), amount, null, "Unit " + unit));
        if (income.signum() > 0) entries.add(PostingService.Entry.cr(accounts.system(AccountService.MAINT_INCOME), income, null, null));
        if (late.signum() > 0) entries.add(PostingService.Entry.cr(accounts.system(AccountService.LATE_FEE_INCOME), late, null, null));
        if (gst.signum() > 0) entries.add(PostingService.Entry.cr(accounts.system(AccountService.OUTPUT_GST), gst, null, null));
        if (roundOff.signum() > 0) entries.add(PostingService.Entry.cr(accounts.system(AccountService.ROUND_OFF), roundOff, null, "Round off"));
        if (roundOff.signum() < 0) entries.add(PostingService.Entry.dr(accounts.system(AccountService.ROUND_OFF), roundOff.negate(), null, "Round off"));
        if (income.signum() < 0) entries.add(PostingService.Entry.dr(accounts.system(AccountService.ROUND_OFF), income.negate(), null, null));
        posting.post(Voucher.Type.SALES, b.getBillDate(), "Maintenance bill " + b.getBillNumber() + " · unit " + unit, b.getBillNumber(),
                Voucher.Source.MAINTENANCE_BILL, b.getId(), entries);
    }

    private void postPayment(Payment p) {
        String mode = p.getPaymentMode() == null ? "" : p.getPaymentMode();
        FinAccount into = "Cash".equalsIgnoreCase(mode) ? accounts.system(AccountService.CASH) : accounts.system(AccountService.BANK);
        String bill = p.getBill() == null ? "" : p.getBill().getBillNumber();
        String unit = p.getBill() == null || p.getBill().getUnit() == null ? "" : p.getBill().getUnit().getNumber();
        posting.post(Voucher.Type.RECEIPT, p.getPaymentDate().toLocalDate(), "Maintenance payment · unit " + unit + " · " + mode,
                p.getTransactionId() != null ? p.getTransactionId() : bill, Voucher.Source.MAINTENANCE_PAYMENT, p.getId(), List.of(
                        PostingService.Entry.dr(into, p.getAmountPaid(), null, mode),
                        PostingService.Entry.cr(accounts.system(AccountService.MAINT_RECEIVABLE), p.getAmountPaid(), null, "Unit " + unit + " · " + bill)));
    }

    private static BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }
}
