package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.ToString;
import lombok.EqualsAndHashCode;


import java.math.BigDecimal;

@Entity
@Table(name = "BillDetailsLineItem", indexes = @Index(name = "idx_bill_line_bill", columnList = "billId"))
@Getter
@Setter
@NoArgsConstructor
@ToString(exclude = {"bill", "billItemConfig"}) // Exclude problematic fields from toString
@EqualsAndHashCode(exclude = {"bill", "billItemConfig"}) // Exclude problematic fields from equals/hashCode
public class BillDetailsLineItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id; // Unique within the bill details context

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "billId", nullable = false)
    private Bill bill;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "billItemConfigId") // Reference to the config used (can be null if manually added?)
    private BillItemConfig billItemConfig;

    @Column(nullable = false)
    private String description; // Description shown on the bill (copied/generated)

    @Column(precision = 19, scale = 4) // Match BillItemConfig rate precision
    private BigDecimal rate;

    private String rateUnit;

    @Column(precision = 15, scale = 2) // Quantity used in calculation (area, usage, 1)
    private BigDecimal quantity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BillItemConfig.CalculationBasis calculationBasis; // Basis used (copied)

    @Column(nullable = false)
    private boolean isTaxable; // Taxability applied (copied)

    @Column(precision = 15, scale = 2)
    private BigDecimal taxableAmount = BigDecimal.ZERO; // Calculated taxable amount for this line

    @Column(precision = 15, scale = 2)
    private BigDecimal nonTaxableAmount = BigDecimal.ZERO; // Calculated non-taxable amount for this line

    @Column(precision = 15, scale = 2)
    private BigDecimal total = BigDecimal.ZERO; // Total for this line (taxable + non-taxable)

    private Integer displayOrder;

    private String sacCode; // SAC code applied (copied)
}
