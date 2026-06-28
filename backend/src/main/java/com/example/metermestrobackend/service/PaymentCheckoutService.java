package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.PaymentVerifyRequestDto;
import com.example.metermestrobackend.dto.RecordPaymentRequestDto;
import com.example.metermestrobackend.model.Bill;
import com.example.metermestrobackend.model.Payment;
import com.example.metermestrobackend.model.UnitResident;
import com.example.metermestrobackend.repository.BillRepository;
import com.example.metermestrobackend.repository.PaymentRepository;
import com.example.metermestrobackend.security.TenantContext;
import com.example.metermestrobackend.service.payment.PaymentGateway;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

/**
 * Orchestrates online bill payment through the active {@link PaymentGateway}: create a provider
 * order for the bill's outstanding amount, then (after checkout) verify the signature and record
 * the payment via {@link PaymentService} — which updates bill status and the ledger. When no
 * gateway is configured, {@code createOrder} reports {@code enabled:false} so the UI offers offline payment.
 */
@Service
public class PaymentCheckoutService {

    private static final String CURRENCY = "INR";
    private static final Logger log = LoggerFactory.getLogger(PaymentCheckoutService.class);

    private final PaymentGateway gateway;
    private final BillRepository billRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentService paymentService;

    public PaymentCheckoutService(PaymentGateway gateway, BillRepository billRepository,
                                  PaymentRepository paymentRepository, PaymentService paymentService) {
        this.gateway = gateway;
        this.billRepository = billRepository;
        this.paymentRepository = paymentRepository;
        this.paymentService = paymentService;
    }

    public Map<String, Object> createOrder(String billId) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new EntityNotFoundException("Bill not found: " + billId));
        if (!gateway.isEnabled()) {
            return Map.of("enabled", false);
        }
        BigDecimal outstanding = outstanding(bill);
        if (outstanding.signum() <= 0) {
            throw new IllegalStateException("This bill has no outstanding amount.");
        }
        PaymentGateway.PaymentOrder order = gateway.createOrder(outstanding, CURRENCY, bill.getId());
        return Map.of(
                "enabled", true,
                "orderId", order.orderId(),
                "keyId", order.keyId(),
                "amount", order.amountMinor(),
                "currency", order.currency(),
                "billNumber", bill.getBillNumber());
    }

    /** Verify the checkout signature and, if valid, record the payment against the bill. */
    @Transactional
    public void verifyAndRecord(PaymentVerifyRequestDto request, String payerEmail) {
        Bill bill = billRepository.findById(request.getBillId())
                .orElseThrow(() -> new EntityNotFoundException("Bill not found: " + request.getBillId()));
        boolean valid = gateway.verifyPayment(
                request.getRazorpayOrderId(), request.getRazorpayPaymentId(), request.getRazorpaySignature());
        if (!valid) {
            throw new IllegalArgumentException("Payment signature verification failed.");
        }
        recordIfNew(bill, request.getRazorpayPaymentId(), request.getRazorpayOrderId(), payerEmail);
    }

    /**
     * Record a verified Razorpay payment from a webhook ({@code order.paid}). The webhook has no
     * JWT, so we set the tenant context from the bill so the new payment/ledger rows are stamped
     * with the correct society. Idempotent — safe even if the browser callback already recorded it.
     */
    @Transactional
    public void handleWebhookPayment(String orderId, String paymentId, String billId) {
        if (billId == null) {
            log.warn("Webhook payment {} has no bill reference (receipt); ignoring.", paymentId);
            return;
        }
        Bill bill = billRepository.findById(billId).orElse(null);
        if (bill == null) {
            log.warn("Webhook references unknown bill {}; ignoring payment {}.", billId, paymentId);
            return;
        }
        String previousSociety = TenantContext.getSocietyId();
        try {
            TenantContext.setSocietyId(bill.getSocietyId()); // so new rows are stamped to the right society
            recordIfNew(bill, paymentId, orderId, ownerEmail(bill));
        } finally {
            TenantContext.setSocietyId(previousSociety);
        }
    }

    /** Record the payment unless one with this provider payment id already exists (idempotency). */
    private void recordIfNew(Bill bill, String paymentId, String orderId, String payerEmail) {
        if (!paymentRepository.findByTransactionId(paymentId).isEmpty()) {
            log.info("Payment {} already recorded for bill {}; skipping (idempotent).", paymentId, bill.getId());
            return;
        }
        RecordPaymentRequestDto record = new RecordPaymentRequestDto();
        record.setBillId(bill.getId());
        record.setAmountPaid(outstanding(bill));
        record.setPaymentDate(LocalDateTime.now());
        record.setPaymentMode("Razorpay");
        record.setTransactionId(paymentId);
        record.setNotes("Online payment (order " + orderId + ")");
        paymentService.recordPayment(record, payerEmail);
    }

    private String ownerEmail(Bill bill) {
        return bill.getUnit().getUnitResidents().stream()
                .filter(ur -> ur.getRelationshipType() == UnitResident.RelationshipType.OWNER)
                .findFirst()
                .map(ur -> ur.getUser().getEmail())
                .orElseThrow(() -> new IllegalStateException("No owner for bill " + bill.getId()));
    }

    private BigDecimal outstanding(Bill bill) {
        BigDecimal paid = paymentRepository.findByBillIdOrderByPaymentDateDesc(bill.getId()).stream()
                .map(Payment::getAmountPaid)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return bill.getAmountDue().subtract(paid);
    }
}
