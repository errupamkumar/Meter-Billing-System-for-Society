package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "Notification")
@Data
@NoArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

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
