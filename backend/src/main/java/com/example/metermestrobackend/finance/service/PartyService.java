package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.dto.FinanceDtos.PartyDto;
import com.example.metermestrobackend.finance.dto.FinanceDtos.PartyRequest;
import com.example.metermestrobackend.finance.model.Expense;
import com.example.metermestrobackend.finance.model.Invoice;
import com.example.metermestrobackend.finance.model.Party;
import com.example.metermestrobackend.finance.repository.ExpenseRepository;
import com.example.metermestrobackend.finance.repository.InvoiceRepository;
import com.example.metermestrobackend.finance.repository.PartyRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Customers and vendors, with what each owes or is owed. */
@Service
public class PartyService {

    private static final List<Invoice.Status> OPEN_INVOICES = List.of(Invoice.Status.ISSUED, Invoice.Status.PARTIALLY_PAID);
    private static final List<Expense.Status> OPEN_EXPENSES = List.of(Expense.Status.UNPAID, Expense.Status.PARTIALLY_PAID);

    private final PartyRepository repository;
    private final InvoiceRepository invoices;
    private final ExpenseRepository expenses;

    public PartyService(PartyRepository repository, InvoiceRepository invoices, ExpenseRepository expenses) {
        this.repository = repository;
        this.invoices = invoices;
        this.expenses = expenses;
    }

    @Transactional(readOnly = true)
    public List<PartyDto> list() {
        String society = FinanceContext.society();
        Map<String, BigDecimal> receivable = new HashMap<>();
        for (Invoice i : invoices.findBySocietyIdAndStatusIn(society, OPEN_INVOICES)) {
            receivable.merge(i.getParty().getId(), i.getBalance(), BigDecimal::add);
        }
        Map<String, BigDecimal> payable = new HashMap<>();
        for (Expense e : expenses.findBySocietyIdAndStatusIn(society, OPEN_EXPENSES)) {
            if (e.getVendor() != null) payable.merge(e.getVendor().getId(), e.getBalance(), BigDecimal::add);
        }
        return repository.findBySocietyIdOrderByNameAsc(society).stream()
                .map(p -> toDto(p, receivable.getOrDefault(p.getId(), BigDecimal.ZERO), payable.getOrDefault(p.getId(), BigDecimal.ZERO)))
                .toList();
    }

    @Transactional(readOnly = true)
    public Party get(String id) {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("Choose a customer or vendor.");
        return FinanceContext.owned(repository.findById(id).orElseThrow(() -> new EntityNotFoundException("Party not found")), "Party");
    }

    @Transactional(readOnly = true)
    public Party customer(String id) {
        Party p = get(id);
        if (p.getType() == Party.Type.VENDOR) throw new IllegalArgumentException(p.getName() + " is a vendor. Mark it as a customer to invoice it.");
        if (!p.isActive()) throw new IllegalArgumentException(p.getName() + " is inactive.");
        return p;
    }

    @Transactional(readOnly = true)
    public Party vendor(String id) {
        Party p = get(id);
        if (p.getType() == Party.Type.CUSTOMER) throw new IllegalArgumentException(p.getName() + " is a customer. Mark it as a vendor to record its bills.");
        if (!p.isActive()) throw new IllegalArgumentException(p.getName() + " is inactive.");
        return p;
    }

    @Transactional
    public PartyDto create(PartyRequest r) {
        Party p = new Party();
        p.setSocietyId(FinanceContext.society());
        apply(p, r);
        return toDto(repository.save(p), BigDecimal.ZERO, BigDecimal.ZERO);
    }

    @Transactional
    public PartyDto update(String id, PartyRequest r) {
        Party p = get(id);
        apply(p, r);
        return toDto(repository.save(p), BigDecimal.ZERO, BigDecimal.ZERO);
    }

    private static void apply(Party p, PartyRequest r) {
        p.setName(r.name().trim());
        p.setType(r.type());
        p.setGstin(blankToNull(r.gstin()));
        p.setEmail(blankToNull(r.email()));
        p.setPhone(blankToNull(r.phone()));
        p.setAddress(blankToNull(r.address()));
        p.setUserId(blankToNull(r.userId()));
        if (r.active() != null) p.setActive(r.active());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    public static PartyDto toDto(Party p, BigDecimal receivable, BigDecimal payable) {
        return new PartyDto(p.getId(), p.getName(), p.getType(), p.getGstin(), p.getEmail(), p.getPhone(), p.getAddress(),
                p.getUserId(), p.isActive(), receivable, payable);
    }
}
