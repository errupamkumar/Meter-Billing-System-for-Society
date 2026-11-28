package com.example.metermestrobackend.finance.web;

import com.example.metermestrobackend.finance.dto.FinanceDtos.*;
import com.example.metermestrobackend.finance.model.Voucher;
import com.example.metermestrobackend.finance.service.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

/** Chart of accounts, customers and vendors, invoices, expenses and vouchers. */
@RestController
@RequestMapping("/api/finance")
public class FinanceRecordsController {

    private final AccountService accounts;
    private final PartyService parties;
    private final InvoiceService invoices;
    private final ExpenseService expenses;
    private final PostingService posting;

    public FinanceRecordsController(AccountService accounts, PartyService parties, InvoiceService invoices, ExpenseService expenses, PostingService posting) {
        this.accounts = accounts;
        this.parties = parties;
        this.invoices = invoices;
        this.expenses = expenses;
        this.posting = posting;
    }

    // ------------------------------------------------------------------ accounts
    @GetMapping("/accounts")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public List<AccountDto> accounts() {
        return accounts.list();
    }

    @GetMapping("/accounts/groups")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public List<GroupInfo> groups() {
        return AccountService.groups();
    }

    @PostMapping("/accounts")
    @PreAuthorize("@perm.has('ACCOUNTS_MANAGE')")
    @ResponseStatus(HttpStatus.CREATED)
    public AccountDto createAccount(@Valid @RequestBody AccountRequest body) {
        return accounts.create(body);
    }

    @PutMapping("/accounts/{id}")
    @PreAuthorize("@perm.has('ACCOUNTS_MANAGE')")
    public AccountDto updateAccount(@PathVariable String id, @Valid @RequestBody AccountRequest body) {
        return accounts.update(id, body);
    }

    @DeleteMapping("/accounts/{id}")
    @PreAuthorize("@perm.has('ACCOUNTS_MANAGE')")
    public ResponseEntity<Void> deleteAccount(@PathVariable String id) {
        accounts.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ------------------------------------------------------------------ parties
    @GetMapping("/parties")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public List<PartyDto> parties() {
        return parties.list();
    }

    @PostMapping("/parties")
    @PreAuthorize("@perm.has('PARTY_MANAGE')")
    @ResponseStatus(HttpStatus.CREATED)
    public PartyDto createParty(@Valid @RequestBody PartyRequest body) {
        return parties.create(body);
    }

    @PutMapping("/parties/{id}")
    @PreAuthorize("@perm.has('PARTY_MANAGE')")
    public PartyDto updateParty(@PathVariable String id, @Valid @RequestBody PartyRequest body) {
        return parties.update(id, body);
    }

    // ------------------------------------------------------------------ invoices
    @GetMapping("/invoices")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public List<InvoiceDto> invoices(@RequestParam(required = false) String status,
                                     @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                     @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                     @RequestParam(required = false) String partyId) {
        return invoices.list(status, from, to, partyId);
    }

    @GetMapping("/invoices/{id}")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public InvoiceDto invoice(@PathVariable String id) {
        return invoices.detail(id);
    }

    @PostMapping("/invoices")
    @ResponseStatus(HttpStatus.CREATED)
    public InvoiceDto createInvoice(@Valid @RequestBody InvoiceRequest body) {
        return invoices.create(body);
    }

    @PutMapping("/invoices/{id}")
    public InvoiceDto updateInvoice(@PathVariable String id, @Valid @RequestBody InvoiceRequest body) {
        return invoices.update(id, body);
    }

    @DeleteMapping("/invoices/{id}")
    public ResponseEntity<Void> deleteInvoice(@PathVariable String id) {
        invoices.deleteDraft(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/invoices/{id}/issue")
    public InvoiceDto issueInvoice(@PathVariable String id) {
        return invoices.issue(id);
    }

    @PostMapping("/invoices/{id}/receipts")
    public InvoiceDto receive(@PathVariable String id, @Valid @RequestBody SettleRequest body) {
        return invoices.receive(id, body);
    }

    @PostMapping("/invoices/{id}/cancel")
    public InvoiceDto cancelInvoice(@PathVariable String id, @Valid @RequestBody CancelRequest body) {
        return invoices.cancel(id, body.reason());
    }

    // ------------------------------------------------------------------ expenses
    @GetMapping("/expenses")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public List<ExpenseDto> expenses(@RequestParam(required = false) String status,
                                     @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                     @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                     @RequestParam(required = false) String accountId,
                                     @RequestParam(required = false) String vendorId) {
        return expenses.list(status, from, to, accountId, vendorId);
    }

    @GetMapping("/expenses/{id}")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public ExpenseDto expense(@PathVariable String id) {
        return expenses.detail(id);
    }

    @PostMapping("/expenses")
    @ResponseStatus(HttpStatus.CREATED)
    public ExpenseDto createExpense(@Valid @RequestBody ExpenseRequest body) {
        return expenses.create(body);
    }

    @PostMapping("/expenses/{id}/payments")
    public ExpenseDto payExpense(@PathVariable String id, @Valid @RequestBody SettleRequest body) {
        return expenses.pay(id, body);
    }

    @PostMapping("/expenses/{id}/cancel")
    public ExpenseDto cancelExpense(@PathVariable String id, @Valid @RequestBody CancelRequest body) {
        return expenses.cancel(id, body.reason());
    }

    // ------------------------------------------------------------------ vouchers (day book, journal entry)
    @GetMapping("/vouchers")
    @PreAuthorize("@perm.has('REPORTS_VIEW') or @perm.has('JOURNAL_POST')")
    public Page<VoucherDto> vouchers(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                     @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                     @RequestParam(required = false) Voucher.Type type,
                                     @RequestParam(defaultValue = "false") boolean includeCancelled,
                                     @RequestParam(required = false) String q,
                                     @RequestParam(defaultValue = "0") int page,
                                     @RequestParam(defaultValue = "50") int size) {
        return posting.search(from, to, type, includeCancelled, q, page, size);
    }

    @GetMapping("/vouchers/{id}")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public VoucherDto voucher(@PathVariable String id) {
        return PostingService.toDto(posting.get(id));
    }

    @PostMapping("/vouchers")
    @PreAuthorize("@perm.has('JOURNAL_POST')")
    @ResponseStatus(HttpStatus.CREATED)
    public VoucherDto postVoucher(@Valid @RequestBody JournalRequest body) {
        return posting.postManual(body);
    }

    @PostMapping("/vouchers/{id}/cancel")
    @PreAuthorize("@perm.has('JOURNAL_POST')")
    public VoucherDto cancelVoucher(@PathVariable String id, @Valid @RequestBody CancelRequest body) {
        return posting.cancelManual(id, body.reason());
    }
}
