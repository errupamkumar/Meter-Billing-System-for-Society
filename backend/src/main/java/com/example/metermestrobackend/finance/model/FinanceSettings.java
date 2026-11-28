package com.example.metermestrobackend.finance.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;

/**
 * Per-society finance configuration: invoice format and numbering, defaults, workflow, the
 * finance modules in use, the dashboard layout and custom invoice fields. Lists and maps are
 * stored as JSON strings and exposed as typed objects by FinanceSettingsService.
 */
@Entity
@Table(name = "fin_settings", uniqueConstraints = @UniqueConstraint(columnNames = {"society_id"}))
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class FinanceSettings implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    // ---------------------------------------------------------------- invoice format
    @Column(name = "invoice_prefix", nullable = false, length = 20)
    private String invoicePrefix = "INV";

    /** Tokens: {PREFIX} {FY} {YYYY} {MM} {SEQ} */
    @Column(name = "invoice_number_format", nullable = false, length = 60)
    private String invoiceNumberFormat = "{PREFIX}/{FY}/{SEQ}";

    @Column(name = "number_padding", nullable = false)
    private int numberPadding = 4;

    @Column(name = "reset_numbering_yearly", nullable = false)
    private boolean resetNumberingYearly = true;

    @Column(name = "invoice_title", nullable = false, length = 60)
    private String invoiceTitle = "Tax invoice";

    @Column(name = "invoice_terms", length = 2000)
    private String invoiceTerms = "Payment is due by the date shown. Please quote the invoice number with your payment.";

    @Column(name = "invoice_footer", length = 500)
    private String invoiceFooter = "This is a computer-generated invoice.";

    /** CLASSIC (boxed, GST columns) or COMPACT (simple list). */
    @Column(name = "invoice_template", nullable = false, length = 20)
    private String invoiceTemplate = "CLASSIC";

    @Column(name = "show_tax_breakdown", nullable = false)
    private boolean showTaxBreakdown = true;

    @Column(name = "show_bank_details", nullable = false)
    private boolean showBankDetails = false;

    @Column(name = "bank_details", length = 500)
    private String bankDetails;

    // ---------------------------------------------------------------- defaults and workflow
    @Column(name = "default_due_days", nullable = false)
    private int defaultDueDays = 15;

    @Column(name = "default_tax_rate", precision = 7, scale = 2, nullable = false)
    private BigDecimal defaultTaxRate = new BigDecimal("18.00");

    /** When true, users with INVOICE_CREATE can only save drafts; INVOICE_APPROVE issues them. */
    @Column(name = "invoice_approval_required", nullable = false)
    private boolean invoiceApprovalRequired = false;

    /** Expenses above this amount need EXPENSE_APPROVE (0 = no limit). */
    @Column(name = "expense_approval_limit", precision = 19, scale = 2, nullable = false)
    private BigDecimal expenseApprovalLimit = BigDecimal.ZERO;

    /** First month of the financial year (4 = April, India). */
    @Column(name = "fy_start_month", nullable = false)
    private int fyStartMonth = 4;

    /** Post maintenance bills and payments to the books automatically. */
    @Column(name = "sync_maintenance", nullable = false)
    private boolean syncMaintenance = true;

    // ---------------------------------------------------------------- JSON configuration
    @Column(name = "modules_json", length = 1000)
    private String modulesJson;

    @Column(name = "dashboard_json", length = 4000)
    private String dashboardJson;

    @Column(name = "custom_fields_json", length = 4000)
    private String customFieldsJson;
}
