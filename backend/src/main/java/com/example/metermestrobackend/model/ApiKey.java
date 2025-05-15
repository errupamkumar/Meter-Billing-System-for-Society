
package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "ApiKeys")
@Data
@NoArgsConstructor
public class ApiKey {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id; // Internal DB ID

    @Column(nullable = false, unique = true)
    private String keyPrefix; // e.g., "mm_sk_" (MeterMaestro Secret Key) + first few chars of a unique part

    @Column(nullable = false, length = 1024) // Store the BCrypt hash
    private String hashedKey;

    @Column(nullable = false)
    private String name; // User-friendly name for the key

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "userId") // Optional: key can be system-wide or belong to a user
    private User user;

    @JdbcTypeCode(SqlTypes.JSON) // Or use a converter for List<String>
    @Column(columnDefinition = "nvarchar(max)") // SQL Server specific for JSON/long string
    private List<String> scopes; // Permissions, e.g., "read:bills", "write:meter_readings"

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime lastUsedAt;

    private LocalDateTime expiresAt; // Optional: for keys that expire

    @Column(nullable = false)
    private boolean isActive = true;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
