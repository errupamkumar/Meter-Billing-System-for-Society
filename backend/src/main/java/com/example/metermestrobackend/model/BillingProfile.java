package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;

/**
 * A society's maintenance-billing rules and bill format. Nothing about a bill is hard-coded: the
 * numbering, dates, interest on arrears, rounding, GST and the printed layout all come from here.
 * Defaults reproduce the platform's original behaviour (see {@code BillingProfileService#defaults}).
 */
@Entity
@Table(name = "billing_profile", uniqueConstraints = @UniqueConstraint(columnNames = {"society_id"}))
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class BillingProfile implements TenantOwned {

    public enum DateRule { GENERATION_DATE, FIRST_OF_PERIOD }

    public enum DueRule { DAYS_AFTER_BILL_DATE, DAY_OF_MONTH }

    /**
     * How interest (delayed payment charges) on unpaid dues is worked out.
     * FLAT_PERCENT: a flat % of the dues per bill (the platform's original rule, uses the late-fee %).
     * ANNUAL_RATE_MONTHLY: annual rate ÷ 12 per monthly bill (Maharashtra bye-law style, e.g. 21% p.a.).
     * ANNUAL_RATE_DAILY: annual rate × days overdue ÷ 365.
     * FIXED_AMOUNT: a fixed penalty whenever dues are unpaid. NONE: no interest.
     */
    public enum InterestMethod { NONE, FLAT_PERCENT, ANNUAL_RATE_MONTHLY, ANNUAL_RATE_DAILY, FIXED_AMOUNT }

    public enum Rounding { NONE, NEAREST_RUPEE, UP_RUPEE, DOWN_RUPEE }

    /** CLASSIC_GST: GST invoice style. SOCIETY_STANDARD: co-operative society maintenance bill (particulars, interest, outstanding). */
    public enum Layout { CLASSIC_GST, SOCIETY_STANDARD }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    // ---------------------------------------------------------------- numbering and dates
    /** Tokens: {PREFIX} {FY} {YYYY} {MM} {UNIT} {SEQ}. */
    @Column(name = "bill_number_format", nullable = false, length = 60)
    // Default reproduces the numbering used before bill formats were configurable (ARG/26-27/A-101-0001).
    private String billNumberFormat = "{PREFIX}/{FY}/{UNIT}-{SEQ}";

    @Column(name = "bill_number_prefix", length = 20)
    private String billNumberPrefix = "ARG";

    @Column(name = "bill_number_padding", nullable = false)
    private int billNumberPadding = 4;

    /** First month of the financial year used by {FY} and the yearly sequence restart. */
    @Column(name = "fy_start_month", nullable = false)
    private int fyStartMonth = 4;

    @Enumerated(EnumType.STRING)
    @Column(name = "bill_date_rule", nullable = false, length = 30)
    private DateRule billDateRule = DateRule.GENERATION_DATE;

    @Enumerated(EnumType.STRING)
    @Column(name = "due_rule", nullable = false, length = 30)
    private DueRule dueRule = DueRule.DAYS_AFTER_BILL_DATE;

    /** For DAY_OF_MONTH: the due day (1–28) in the bill month. Days-after uses Billing settings → days to pay. */
    @Column(name = "due_day_of_month", nullable = false)
    private int dueDayOfMonth = 15;

    // ---------------------------------------------------------------- interest on arrears
    @Enumerated(EnumType.STRING)
    @Column(name = "interest_method", nullable = false, length = 30)
    private InterestMethod interestMethod = InterestMethod.FLAT_PERCENT;

    @Column(name = "interest_rate_annual", precision = 7, scale = 3, nullable = false)
    private BigDecimal interestRateAnnual = new BigDecimal("21");

    @Column(name = "interest_fixed_amount", precision = 19, scale = 2, nullable = false)
    private BigDecimal interestFixedAmount = BigDecimal.ZERO;

    /** Days after the due date before interest starts. */
    @Column(name = "interest_grace_days", nullable = false)
    private int interestGraceDays = 0;

    /** Label printed on the bill; {RATE} becomes the annual rate, e.g. "Interest@{RATE}%". */
    @Column(name = "interest_label", nullable = false, length = 60)
    private String interestLabel = "Delayed payment charges";

    @Enumerated(EnumType.STRING)
    @Column(name = "interest_rounding", nullable = false, length = 20)
    private Rounding interestRounding = Rounding.NONE;

    // ---------------------------------------------------------------- tax and rounding
    /** Societies not registered under GST bill without tax, whatever the charge heads say. */
    @Column(name = "gst_applicable", nullable = false)
    private boolean gstApplicable = true;

    @Enumerated(EnumType.STRING)
    @Column(name = "line_rounding", nullable = false, length = 20)
    private Rounding lineRounding = Rounding.NONE;

    @Enumerated(EnumType.STRING)
    @Column(name = "total_rounding", nullable = false, length = 20)
    private Rounding totalRounding = Rounding.NONE;

    // ---------------------------------------------------------------- printed bill
    @Enumerated(EnumType.STRING)
    @Column(name = "layout", nullable = false, length = 30)
    private Layout layout = Layout.CLASSIC_GST;

    @Column(name = "bill_title", nullable = false, length = 80)
    private String billTitle = "Maintenance bill";

    @Column(name = "registration_number", length = 200)
    private String registrationNumber;

    /** Label for a unit, and for units in commercial buildings. */
    @Column(name = "unit_label", nullable = false, length = 30)
    private String unitLabel = "Flat No";

    @Column(name = "commercial_unit_label", nullable = false, length = 30)
    private String commercialUnitLabel = "Shop No";

    /** Print charge heads that come to zero for a unit (society bills usually list every head). */
    @Column(name = "show_zero_lines", nullable = false)
    private boolean showZeroLines = false;

    /** One note per line, printed numbered. Tokens: {SOCIETY} {PAYEE} {RATE} {BANK}. */
    @Column(name = "notes", length = 3000)
    private String notes;

    @Column(name = "payee_name", length = 160)
    private String payeeName;

    @Column(name = "bank_details", length = 500)
    private String bankDetails;

    @Column(name = "signatory_for", length = 160)
    private String signatoryFor = "For {SOCIETY}";

    @Column(name = "signatory_title", length = 160)
    private String signatoryTitle = "Authorised signatory";

    @Column(name = "footer_note", length = 300)
    private String footerNote = "This is a computer-generated document. No signature is required.";

    // ---------------------------------------------------------------- compliance guard rails (warnings only)
    /** Warn when the interest rate exceeds this (bye-laws / state rules); 0 = no warning. */
    @Column(name = "max_interest_rate_annual", precision = 7, scale = 3, nullable = false)
    private BigDecimal maxInterestRateAnnual = new BigDecimal("21");

    /** Warn when a non-occupancy style charge exceeds this % of its base charge (Maharashtra: 10%). */
    @Column(name = "max_percent_of_head", precision = 7, scale = 3, nullable = false)
    private BigDecimal maxPercentOfHead = new BigDecimal("10");
}
