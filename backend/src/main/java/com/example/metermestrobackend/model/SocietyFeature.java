package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.FeatureKey;
import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

/**
 * An explicit per-society override for whether a {@link FeatureKey module} is enabled.
 * Absence of a row means "use the default" (enabled). Tenant-scoped like all society data.
 */
@Entity
@Table(name = "society_feature", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"society_id", "feature_key"})
})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class SocietyFeature implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Enumerated(EnumType.STRING)
    @Column(name = "feature_key", nullable = false)
    private FeatureKey featureKey;

    @Column(nullable = false)
    private boolean enabled = true;
}
