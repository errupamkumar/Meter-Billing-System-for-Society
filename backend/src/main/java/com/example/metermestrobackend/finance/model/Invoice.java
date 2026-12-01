package com.example.metermestrobackend.finance.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** A sales invoice to a customer (hall hire, parking, sale of scrap, services to members, …). */
@Entity
@Table(name = "fin_invoice", uniqueConstraints = @UniqueConstraint(columnNames = {"society_id", "number"}),
        indexes = @Index(name = "idx_fin_invoice_party", columnList = "party_id"))
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Invoice implements TenantOwned {

    /** DRAFT is editable; ISSUED posts the sales voucher; payments move it to PARTIALLY_PAID / PAID. */
    public enum Status { DRAFT, ISSUED, PARTIALLY_PAID, PAID, CANCELLED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    /** Assigned on issue from the configured invoice format; drafts carry "DRAFT-…" */
    @Column(nullable = false, length = 60)
    private String number;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "party_id", nullable = false)
    private Party party;

    @Column(name = "invoice_date", nullable = false)
    private LocalDate date;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.DRAFT;

    /** true: IGST (inter-state); false: CGST + SGST (intra-state). */
    @Column(name = "inter_state", nullable = false)
    private boolean interState;

    @Column(precision = 19, scale = 2, nullable = false)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @Column(name = "tax_total", precision = 19, scale = 2, nullable = false)
    private BigDecimal taxTotal = BigDecimal.ZERO;

    @Column(name = "round_off", precision = 19, scale = 2, nullable = false)
    private BigDecimal roundOff = BigDecimal.ZERO;

    @Column(precision = 19, scale = 2, nullable = false)
    private BigDecimal total = BigDecimal.ZERO;

    @Column(name = "amount_paid", precision = 19, scale = 2, nullable = false)
    private BigDecimal amountPaid = BigDecimal.ZERO;

    @Column(length = 2000)
    private String notes;

    /** Values of the admin-defined custom invoice fields, as a JSON object. */
    @Column(name = "custom_fields", length = 4000)
    private String customFields;

    @Column(name = "voucher_id", length = 64)
    private String voucherId;

    @Column(name = "created_by", length = 120)
    private String createdBy;

    @Column(name = "issued_by", length = 120)
    private String issuedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("lineOrder ASC")
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private List<InvoiceLine> lines = new ArrayList<>();

    public BigDecimal getBalance() {
        return total.subtract(amountPaid);
    }
}
