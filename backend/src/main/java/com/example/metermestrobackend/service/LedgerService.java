package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.LedgerEntryDto;
import com.example.metermestrobackend.mapper.LedgerMapper;
import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.BillRepository;
import com.example.metermestrobackend.repository.LedgerEntryRepository;
import com.example.metermestrobackend.repository.PaymentRepository;
import com.example.metermestrobackend.repository.UnitRepository;
import com.example.metermestrobackend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class LedgerService {

    private static final Logger log = LoggerFactory.getLogger(LedgerService.class);

    @Autowired
    private LedgerEntryRepository ledgerEntryRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UnitRepository unitRepository;

    @Autowired
    private BillRepository billRepository; // To fetch bill details for narration

    @Autowired
    private PaymentRepository paymentRepository; // To fetch payment details for narration


    @Autowired
    private LedgerMapper ledgerMapper;

    @Transactional
    public void createLedgerEntryForBill(Bill bill) {
        if (ledgerEntryRepository.existsByRelatedBillId(bill.getId())) {
            log.info("Ledger entry for bill ID {} already exists. Skipping creation.", bill.getId());
            // Potentially update if bill details changed? For now, simple skip.
            return;
        }

        User user = bill.getUnit().getUnitResidents().stream()
                .filter(ur -> ur.getRelationshipType() == UnitResident.RelationshipType.OWNER)
                .findFirst()
                .map(UnitResident::getUser)
                .orElseThrow(() -> new IllegalStateException("Bill " + bill.getId() + " has no owner associated with its unit."));

        Unit unit = bill.getUnit();

        LedgerEntry entry = new LedgerEntry();
        entry.setUser(user);
        entry.setUnit(unit);
        entry.setEntryDate(bill.getBillDate());
        entry.setDocumentNumber(bill.getBillNumber());
        String narration = String.format("Period: %s %d (Invoice: %.2f, Tax: %.2f)",
                bill.getBillMonth(), bill.getBillYear(),
                bill.getCurrentCharges().subtract(bill.getTotalGstAmount()), // Assuming currentCharges includes GST
                bill.getTotalGstAmount());
        entry.setNarration(narration);
        entry.setEntryType(LedgerEntry.LedgerEntryType.DEBIT);
        entry.setDebitAmount(bill.getAmountDue());
        entry.setCreditAmount(BigDecimal.ZERO);
        entry.setRelatedBill(bill);

        // Calculate balance
        Optional<LedgerEntry> lastEntryOpt = ledgerEntryRepository.findFirstByUserAndUnitOrderByEntryDateDescCreatedAtDesc(user, unit);
        BigDecimal lastBalance = lastEntryOpt.map(LedgerEntry::getBalanceAfterTransaction).orElse(BigDecimal.ZERO);
        entry.setBalanceAfterTransaction(lastBalance.add(bill.getAmountDue()));

        ledgerEntryRepository.save(entry);
        log.info("Created DEBIT ledger entry for Bill ID: {}, User: {}", bill.getId(), user.getEmail());
    }

    @Transactional
    public void createLedgerEntryForPayment(Payment payment) {
        if (ledgerEntryRepository.existsByRelatedPaymentId(payment.getId())) {
            log.info("Ledger entry for payment ID {} already exists. Skipping creation.", payment.getId());
            return;
        }
        User user = payment.getUser();
        Unit unit = payment.getBill().getUnit(); // Payment is linked to a bill, which is linked to a unit

        LedgerEntry entry = new LedgerEntry();
        entry.setUser(user);
        entry.setUnit(unit);
        entry.setEntryDate(payment.getPaymentDate().toLocalDate());
        entry.setDocumentNumber(payment.getTransactionId() != null ? payment.getTransactionId() : payment.getId());
        String narration = String.format("Received Amount from Customer via: %s", payment.getPaymentMode());
        if (payment.getTransactionId() != null) {
            narration += String.format(" No:%s", payment.getTransactionId());
        }
        entry.setNarration(narration);
        entry.setEntryType(LedgerEntry.LedgerEntryType.CREDIT);
        entry.setDebitAmount(BigDecimal.ZERO);
        entry.setCreditAmount(payment.getAmountPaid());
        entry.setRelatedPayment(payment);

        // Calculate balance
        Optional<LedgerEntry> lastEntryOpt = ledgerEntryRepository.findFirstByUserAndUnitOrderByEntryDateDescCreatedAtDesc(user, unit);
        BigDecimal lastBalance = lastEntryOpt.map(LedgerEntry::getBalanceAfterTransaction).orElse(BigDecimal.ZERO);
        entry.setBalanceAfterTransaction(lastBalance.subtract(payment.getAmountPaid()));

        ledgerEntryRepository.save(entry);
        log.info("Created CREDIT ledger entry for Payment ID: {}, User: {}", payment.getId(), user.getEmail());
    }

    /**
     * Post a generic DEBIT (a charge) to a resident's ledger — used for non-bill charges such as
     * amenity booking fees. The running balance is carried forward from the user+unit's last entry.
     */
    @Transactional
    public void createDebitEntry(String userId, String unitId, LocalDate date,
                                 String documentNumber, String narration, BigDecimal amount) {
        if (amount == null || amount.signum() <= 0) {
            return;
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + userId));
        Unit unit = unitRepository.findById(unitId)
                .orElseThrow(() -> new EntityNotFoundException("Unit not found: " + unitId));

        LedgerEntry entry = new LedgerEntry();
        entry.setUser(user);
        entry.setUnit(unit);
        entry.setEntryDate(date);
        entry.setDocumentNumber(documentNumber);
        entry.setNarration(narration);
        entry.setEntryType(LedgerEntry.LedgerEntryType.DEBIT);
        entry.setDebitAmount(amount);
        entry.setCreditAmount(BigDecimal.ZERO);

        BigDecimal lastBalance = ledgerEntryRepository
                .findFirstByUserAndUnitOrderByEntryDateDescCreatedAtDesc(user, unit)
                .map(LedgerEntry::getBalanceAfterTransaction).orElse(BigDecimal.ZERO);
        entry.setBalanceAfterTransaction(lastBalance.add(amount));

        ledgerEntryRepository.save(entry);
        log.info("Created DEBIT ledger entry '{}' ({}), User: {}", documentNumber, amount, user.getEmail());
    }

    @Transactional(readOnly = true)
    public List<LedgerEntryDto> getLedgerForUserAndUnit(String userId, String unitId, LocalDate fromDate, LocalDate toDate) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with ID: " + userId));
        Unit unit = unitRepository.findById(unitId)
                .orElseThrow(() -> new EntityNotFoundException("Unit not found with ID: " + unitId));

        // 1. Calculate Opening Balance as of fromDate
        BigDecimal openingBalanceValue = ledgerEntryRepository.getBalanceAsOfDate(userId, unitId, fromDate)
                .orElse(BigDecimal.ZERO);

        LedgerEntryDto openingBalanceEntry = new LedgerEntryDto();
        openingBalanceEntry.setUserId(userId);
        openingBalanceEntry.setUserName(user.getName());
        openingBalanceEntry.setUnitId(unitId);
        openingBalanceEntry.setUnitNumber(unit.getNumber());
        openingBalanceEntry.setEntryDate(fromDate.minusDays(1)); // Typically shown as end of previous day
        openingBalanceEntry.setDocumentNumber("OpeningBalance");
        openingBalanceEntry.setNarration("Opening Balance as on " + fromDate.toString());
        openingBalanceEntry.setEntryType(LedgerEntry.LedgerEntryType.OPENING_BALANCE);
        if (openingBalanceValue.compareTo(BigDecimal.ZERO) >= 0) {
            openingBalanceEntry.setDebitAmount(openingBalanceValue);
            openingBalanceEntry.setCreditAmount(BigDecimal.ZERO);
        } else {
            openingBalanceEntry.setDebitAmount(BigDecimal.ZERO);
            openingBalanceEntry.setCreditAmount(openingBalanceValue.abs());
        }
        openingBalanceEntry.setBalanceAfterTransaction(openingBalanceValue);


        // 2. Fetch transactions within the date range
        List<LedgerEntry> entriesInPeriod = ledgerEntryRepository
                .findByUserIdAndUnitIdAndEntryDateBetweenOrderByEntryDateAscCreatedAtAsc(userId, unitId, fromDate, toDate);

        List<LedgerEntryDto> resultDtos = new ArrayList<>();
        resultDtos.add(openingBalanceEntry);

        BigDecimal runningBalance = openingBalanceValue;
        for (LedgerEntry entry : entriesInPeriod) {
            LedgerEntryDto dto = ledgerMapper.toDto(entry);
            if (dto.getEntryType() == LedgerEntry.LedgerEntryType.DEBIT) {
                runningBalance = runningBalance.add(dto.getDebitAmount());
            } else if (dto.getEntryType() == LedgerEntry.LedgerEntryType.CREDIT) {
                runningBalance = runningBalance.subtract(dto.getCreditAmount());
            }
            dto.setBalanceAfterTransaction(runningBalance); // Set recalculated running balance
            resultDtos.add(dto);
        }

        log.info("Fetched ledger for User ID: {}, Unit ID: {} from {} to {}. Entries: {}", userId, unitId, fromDate, toDate, resultDtos.size());
        return resultDtos;
    }
}
