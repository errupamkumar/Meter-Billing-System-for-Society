package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

import java.math.BigDecimal;
import java.time.LocalTime;

/**
 * A bookable society amenity (community hall, gym, pool, guest room, …) with its booking rules.
 * Tenant-scoped: each society defines its own amenities.
 */
@Entity
@Table(name = "amenity")
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Amenity implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(nullable = false)
    private String name;

    private String description;

    /** Free-text category, e.g. HALL, GYM, POOL, GUEST_ROOM, COURT. */
    private String category;

    /** Number of simultaneous bookings allowed for the same time window (1 = exclusive use). */
    @Column(nullable = false)
    private int maxConcurrentBookings = 1;

    /** Daily availability window. Bookings must fall inside [openingTime, closingTime]. */
    private LocalTime openingTime;
    private LocalTime closingTime;

    /** How many days ahead a resident may book (0 = no limit). */
    private int advanceBookingDays = 30;

    /** Whether a booking needs admin approval before it is confirmed. */
    private boolean requiresApproval = true;

    /** Optional booking fee posted to the resident's account when approved. */
    @Column(precision = 15, scale = 2)
    private BigDecimal fee = BigDecimal.ZERO;

    /** Whether the amenity is currently bookable. */
    private boolean active = true;
}
