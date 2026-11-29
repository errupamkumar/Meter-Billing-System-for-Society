package com.example.metermestrobackend.finance.dto;

import com.example.metermestrobackend.finance.model.AccountGroup;
import com.example.metermestrobackend.finance.model.Party;
import com.example.metermestrobackend.finance.model.Voucher;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** Request and response shapes of the finance API (records serialise to plain JSON). */
public final class FinanceDtos {

    private FinanceDtos() {
    }

    // ------------------------------------------------------------------ configuration
    public record CardConfig(@NotBlank String key, boolean visible) {}

    public record DashboardConfig(List<CardConfig> kpis, List<CardConfig> widgets) {}

    public record Modules(boolean invoicing, boolean expenses, boolean accounting, boolean reports) {}

    public record CustomField(@NotBlank @Size(max = 40) String key, @NotBlank @Size(max = 60) String label, boolean required) {}

    public record SettingsDto(
            @NotBlank @Size(max = 20) String invoicePrefix,
            @NotBlank @Size(max = 60) @Pattern(regexp = ".*\\{SEQ}.*", message = "The number format must contain {SEQ}.") String invoiceNumberFormat,
            @Min(1) @Max(8) int numberPadding,
            boolean resetNumberingYearly,
            @NotBlank @Size(max = 60) String invoiceTitle,
            @Size(max = 2000) String invoiceTerms,
            @Size(max = 500) String invoiceFooter,
            @Pattern(regexp = "CLASSIC|COMPACT") String invoiceTemplate,
            boolean showTaxBreakdown,
            boolean showBankDetails,
            @Size(max = 500) String bankDetails,
            @Min(0) @Max(365) int defaultDueDays,
            @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal defaultTaxRate,
            boolean invoiceApprovalRequired,
            @NotNull @DecimalMin("0") BigDecimal expenseApprovalLimit,
            @Min(1) @Max(12) int fyStartMonth,
            boolean syncMaintenance,
            @NotNull Modules modules,
            @NotNull @Valid DashboardConfig dashboard,
            @NotNull List<@Valid CustomField> customFields,
            /** Read-only: preview of the next invoice number. */
            String nextInvoiceNumber) {}

    public record PermissionMatrix(List<PermissionInfo> permissions, List<String> roles, Map<String, Map<String, Boolean>> grants) {}

    public record PermissionInfo(String key, String label) {}

    public record SetPermission(@NotBlank String role, @NotBlank String permission, boolean granted) {}

    /** The supplier printed on invoices: the society and the company that manages its accounts. */
    public record Organisation(String societyName, String address, String state, String stateCode, String companyName,
                               String companyAddress, String gstin, String pan) {}

    /**
     * @param permissions        finance permissions (empty while the accounting module is off)
     * @param billingPermissions maintenance-billing permissions, independent of the accounting module
     */
    public record MeDto(String role, String name, List<String> permissions, Modules modules, boolean invoiceApprovalRequired,
                        Organisation organisation, List<String> billingPermissions, boolean accountingEnabled) {}

    // ------------------------------------------------------------------ accounts
    public record AccountDto(String id, String code, String name, AccountGroup group, String groupLabel, String nature,
                             String systemKey, boolean system, boolean active, BigDecimal openingBalance,
                             BigDecimal balance, String description) {}

    public record AccountRequest(@NotBlank @Size(max = 20) String code, @NotBlank @Size(max = 120) String name,
                                 @NotNull AccountGroup group, BigDecimal openingBalance, Boolean active,
                                 @Size(max = 500) String description) {}

    public record GroupInfo(String key, String label, String nature) {}

    // ------------------------------------------------------------------ parties
    public record PartyDto(String id, String name, Party.Type type, String gstin, String email, String phone, String address,
                           String userId, boolean active, BigDecimal receivable, BigDecimal payable) {}

    public record PartyRequest(@NotBlank @Size(max = 160) String name, @NotNull Party.Type type,
                               @Size(max = 20) @Pattern(regexp = "^$|^[0-9A-Z]{15}$", message = "GSTIN has 15 capital letters and digits.") String gstin,
                               @Size(max = 160) @Email String email, @Size(max = 30) String phone, @Size(max = 500) String address,
                               String userId, Boolean active) {}

    // ------------------------------------------------------------------ vouchers
    public record LineRequest(@NotBlank String accountId, BigDecimal debit, BigDecimal credit, String partyId, @Size(max = 500) String description) {}

    public record JournalRequest(@NotNull Voucher.Type type, @NotNull LocalDate date, @Size(max = 1000) String narration,
                                 @Size(max = 120) String reference, @NotNull @Size(min = 2, message = "A voucher needs at least two lines.") List<@Valid LineRequest> lines) {}

    public record LineDto(String id, String accountId, String accountCode, String accountName, String partyId,
                          BigDecimal debit, BigDecimal credit, String description) {}

    public record VoucherDto(String id, Voucher.Type type, String number, LocalDate date, String narration, String reference,
                             Voucher.Source source, String sourceId, Voucher.Status status, BigDecimal amount, String createdBy,
                             LocalDateTime createdAt, String cancelReason, List<LineDto> lines) {}

    public record CancelRequest(@NotBlank(message = "Say why the voucher is cancelled.") @Size(max = 500) String reason) {}

    // ------------------------------------------------------------------ invoices
    public record InvoiceLineRequest(@NotBlank @Size(max = 300) String description, @Size(max = 20) String hsnSac,
                                     String accountId, @NotNull @DecimalMin(value = "0.001", message = "Quantity must be more than zero") BigDecimal quantity,
                                     @NotNull @DecimalMin(value = "0", message = "Rate cannot be negative") BigDecimal rate,
                                     @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal taxRate) {}

    public record InvoiceRequest(@NotBlank String partyId, @NotNull LocalDate date, LocalDate dueDate, boolean interState,
                                 @Size(max = 2000) String notes, Map<String, String> customFields,
                                 @NotNull @Size(min = 1, message = "Add at least one line.") List<@Valid InvoiceLineRequest> lines,
                                 /** Issue immediately (needs INVOICE_APPROVE when approval is required). */
                                 boolean issue) {}

    public record InvoiceLineDto(String id, String description, String hsnSac, String accountId, String accountName,
                                 BigDecimal quantity, BigDecimal rate, BigDecimal taxRate, BigDecimal amount, BigDecimal taxAmount) {}

    public record SettlementDto(String id, LocalDate date, BigDecimal amount, String accountId, String accountName,
                                String mode, String reference, String voucherId, String createdBy) {}

    public record InvoiceDto(String id, String number, PartyDto party, LocalDate date, LocalDate dueDate, String status,
                             boolean interState, BigDecimal subtotal, BigDecimal taxTotal, BigDecimal cgst, BigDecimal sgst,
                             BigDecimal igst, BigDecimal roundOff, BigDecimal total, BigDecimal amountPaid, BigDecimal balance,
                             String notes, Map<String, String> customFields, String voucherId, String createdBy, String issuedBy,
                             LocalDateTime createdAt, boolean overdue, List<InvoiceLineDto> lines, List<SettlementDto> receipts) {}

    public record SettleRequest(@NotNull LocalDate date, @NotNull @DecimalMin(value = "0.01", message = "Amount must be more than zero") BigDecimal amount,
                                @NotBlank String accountId, @Size(max = 40) String mode, @Size(max = 120) String reference) {}

    // ------------------------------------------------------------------ expenses
    public record ExpenseRequest(@NotNull LocalDate date, @NotBlank String accountId, String vendorId,
                                 @NotBlank @Size(max = 300) String description,
                                 @NotNull @DecimalMin(value = "0.01", message = "Amount must be more than zero") BigDecimal amount,
                                 @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal taxRate,
                                 /** Cash or bank account it was paid from; null = unpaid (payable to the vendor). */
                                 String paidFromAccountId, LocalDate dueDate,
                                 @Size(max = 80) String reference, @Size(max = 1000) String notes) {}

    public record ExpenseDto(String id, String number, LocalDate date, LocalDate dueDate, String accountId, String accountName,
                             String vendorId, String vendorName, String description, BigDecimal amount, BigDecimal taxRate,
                             BigDecimal taxAmount, BigDecimal total, BigDecimal amountPaid, BigDecimal balance, String status,
                             String reference, String notes, String voucherId, String createdBy, LocalDateTime createdAt,
                             boolean overdue, List<SettlementDto> payments) {}
}
