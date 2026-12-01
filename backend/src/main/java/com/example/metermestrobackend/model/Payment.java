package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "Payment", indexes = {@Index(name = "idx_payment_society", columnList = "societyId"), @Index(name = "idx_payment_bill", columnList = "billId"), @Index(name = "idx_payment_user", columnList = "userId")})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Payment implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    /** Tenant key: the id of the owning HousingComplex (society). */
    @Column(name = "societyId")
    private String societyId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "billId", nullable = false)
    private Bill bill;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "userId", nullable = false) // Resident user who made the payment
    private User user;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amountPaid;

    @Column(nullable = false)
    private LocalDateTime paymentDate;

    private String paymentMode; // e.g., "Online", "Cheque", "Cash"

    private String transactionId; // Gateway transaction ID or Cheque number

    private String notes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receivedByUserId") // Staff user who recorded offline payment
    private User receivedByUser;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now(); // Record creation timestamp
}
