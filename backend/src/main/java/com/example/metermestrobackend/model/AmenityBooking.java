package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A reservation of an {@link Amenity} for a time window. Foreign keys are stored as plain ids
 * (denormalized) to keep the entity tenant-scopable and serialization-safe. Tenant-scoped.
 */
@Entity
@Table(name = "amenity_booking", indexes = @Index(name = "idx_booking_society", columnList = "society_id"))
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class AmenityBooking implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(name = "amenity_id", nullable = false)
    private String amenityId;

    /** The resident who made the booking. */
    @Column(name = "user_id", nullable = false)
    private String userId;

    /** Optional unit the booking is associated with (for billing the fee). */
    @Column(name = "unit_id")
    private String unitId;

    @Column(nullable = false)
    private LocalDateTime startAt;

    @Column(nullable = false)
    private LocalDateTime endAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BookingStatus status = BookingStatus.PENDING;

    @Column(precision = 15, scale = 2)
    private BigDecimal fee = BigDecimal.ZERO;

    private String notes;

    /** Admin who approved/rejected, and when. */
    private String decidedByUserId;
    private LocalDateTime decidedAt;

    @CreationTimestamp
    private LocalDateTime createdAt;

    public enum BookingStatus {
        PENDING, APPROVED, REJECTED, CANCELLED, COMPLETED
    }
}
