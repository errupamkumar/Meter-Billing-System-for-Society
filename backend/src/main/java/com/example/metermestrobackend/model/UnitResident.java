package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "UnitResident", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"unitId", "userId"}) // Ensure a user isn't linked to the same unit twice
}, indexes = @Index(name = "idx_unit_resident_user", columnList = "userId"))
@Data
@NoArgsConstructor
public class UnitResident {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "unitId", nullable = false)
    private Unit unit;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "userId", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    private RelationshipType relationshipType; // Optional: 'owner', 'tenant', 'family_member'

    public enum RelationshipType {
        OWNER, TENANT, FAMILY_MEMBER, RESIDENT
    }
}
