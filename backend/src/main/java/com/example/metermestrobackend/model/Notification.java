package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Filter;

import java.time.LocalDateTime;

@Entity
@Table(name = "Notification", indexes = @Index(name = "idx_notification_society", columnList = "societyId"))
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Notification implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    /** Tenant key: the id of the owning HousingComplex (society). */
    @Column(name = "societyId")
    private String societyId;

    @Column(nullable = false, length = 255)
    private String title;

    @Lob
    @Column(nullable = false)
    private String message;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_type", nullable = false)
    private TargetType targetType;

    @Column(name = "target_id") // Can be userId, buildingId, complexId, or null
    private String targetId;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_role") // For role-based notifications
    private User.Role targetRole;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "scheduled_at")
    private LocalDateTime scheduledAt;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;

    public enum TargetType {
        USER,           // Specific user
        BUILDING,       // All residents in a building
        COMPLEX,        // All residents in a complex
        ROLE,           // All users of a specific role (e.g., all STAFF)
        ALL_RESIDENTS,
        ALL_STAFF,
        GLOBAL          // All users
    }
}
