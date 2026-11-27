package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.PaymentDto;
import com.example.metermestrobackend.dto.PaymentSearchCriteria;
import com.example.metermestrobackend.repository.spec.PaymentSpecifications;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.example.metermestrobackend.dto.RecordPaymentRequestDto;
import com.example.metermestrobackend.mapper.PaymentMapper;
import com.example.metermestrobackend.model.Bill;
import com.example.metermestrobackend.model.Payment;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.BillRepository;
import com.example.metermestrobackend.repository.PaymentRepository;
import com.example.metermestrobackend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    @Autowired
    private PaymentRepository paymentRepository;
    @Autowired
    private BillRepository billRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PaymentMapper paymentMapper;
    @Autowired
    private LedgerService ledgerService; // Inject LedgerService


    @Transactional
    public Payment recordPayment(RecordPaymentRequestDto request, String receivedByEmail) {
        log.info("Recording payment for Bill ID: {}", request.getBillId());

        Bill bill = billRepository.findById(request.getBillId())
                .orElseThrow(() -> new EntityNotFoundException("Bill not found with ID: " + request.getBillId()));

        User receivedByUser = userRepository.findByEmail(receivedByEmail)
                .orElseThrow(() -> new EntityNotFoundException("Receiving user not found with email: " + receivedByEmail));

        // Assuming the User associated with the Unit on the Bill is the payer
        User payingUser = bill.getUnit().getUnitResidents().stream()
                .filter(ur -> ur.getRelationshipType() == ur.getRelationshipType().OWNER)
                .findFirst()
                .map(ur -> ur.getUser())
                .orElseThrow(() -> new IllegalStateException("Could not determine paying user for bill " + bill.getId()));


        Payment payment = new Payment();
        payment.setBill(bill);
        payment.setUser(payingUser); // The resident associated with the bill's unit
        payment.setAmountPaid(request.getAmountPaid());
        payment.setPaymentDate(request.getPaymentDate());
        payment.setPaymentMode(request.getPaymentMode());
        payment.setTransactionId(request.getTransactionId());
        payment.setNotes(request.getNotes());
        payment.setReceivedByUser(receivedByUser); // Staff/Admin who recorded it
        payment.setCreatedAt(java.time.LocalDateTime.now());

        Payment savedPayment = paymentRepository.save(payment);
        log.info("Payment recorded successfully with ID: {}", savedPayment.getId());

        // Update Bill Status based on payment
        updateBillStatus(bill.getId());

        // Create ledger entry for the payment
        try {
            ledgerService.createLedgerEntryForPayment(savedPayment);
        } catch (Exception e) {
            log.error("Failed to create ledger entry for payment ID {}: {}", savedPayment.getId(), e.getMessage(), e);
            // Consider policy on how to handle this failure
        }


        return savedPayment;
    }

    @Transactional // Ensure status update is part of the transaction
    public void updateBillStatus(String billId) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new EntityNotFoundException("Bill not found with ID: " + billId));

        List<Payment> payments = paymentRepository.findByBillIdOrderByPaymentDateDesc(billId);
        BigDecimal totalPaid = payments.stream()
                .map(Payment::getAmountPaid)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        log.debug("Updating status for Bill ID: {}. Total Paid: {}, Amount Due: {}", billId, totalPaid, bill.getAmountDue());

        if (totalPaid.compareTo(BigDecimal.ZERO) == 0) {
            // If somehow all payments were deleted, reset status? Or leave as is?
            // For simplicity, let's assume payments aren't deleted often.
            // If bill was previously Paid/PartiallyPaid, revert to GENERATED/SENT/OVERDUE?
            // Current logic: If no payments, don't automatically change status unless it's DRAFT.
            if (bill.getStatus() == Bill.BillStatus.DRAFT) {
                // Do nothing or move to GENERATED? Depends on workflow.
            }
        } else if (totalPaid.compareTo(bill.getAmountDue()) >= 0) {
            if (bill.getStatus() != Bill.BillStatus.PAID) {
                bill.setStatus(Bill.BillStatus.PAID);
                // Set paymentDate on the bill to the date of the latest payment?
                bill.setPaymentDate(payments.get(0).getPaymentDate()); // Assuming list is sorted desc
                billRepository.save(bill);
                log.info("Bill ID: {} marked as PAID.", billId);
            }
        } else {
            if (bill.getStatus() != Bill.BillStatus.PARTIALLY_PAID) {
                bill.setStatus(Bill.BillStatus.PARTIALLY_PAID);
                bill.setPaymentDate(null); // Clear overall payment date if only partial
                billRepository.save(bill);
                log.info("Bill ID: {} marked as PARTIALLY_PAID.", billId);
            }
        }
        // Note: Overdue status should likely be handled by a scheduled task checking due dates, not just here.
    }


    public List<PaymentDto> getPaymentsForBill(String billId) {
        log.debug("Fetching payments for Bill ID: {}", billId);
        List<Payment> payments = paymentRepository.findByBillIdOrderByPaymentDateDesc(billId);
        return paymentMapper.toDto(payments);
    }

    public List<PaymentDto> getPaymentsByUser(String userId) {
        log.debug("Fetching payments for User ID: {}", userId);
        List<Payment> payments = paymentRepository.findByUserIdOrderByPaymentDateDesc(userId);
        return paymentMapper.toDto(payments);
    }

    /** Paginated, filterable transaction history for admins/staff. Read-only; scoped to the caller's society. */
    @Transactional(readOnly = true)
    public Page<PaymentDto> searchPayments(PaymentSearchCriteria criteria, Pageable pageable) {
        log.debug("Searching payments with criteria {} and pageable {}", criteria, pageable);
        return paymentRepository.findAll(PaymentSpecifications.matching(criteria), pageable).map(paymentMapper::toDto);
    }
}

