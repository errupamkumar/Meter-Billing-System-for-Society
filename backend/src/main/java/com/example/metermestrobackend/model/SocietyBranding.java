package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

/**
 * White-label branding for a society: display name, logo and theme colors used by the frontend.
 * One row per society (society_id unique). Tenant-scoped.
 */
@Entity
@Table(name = "society_branding", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"society_id"})
})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class SocietyBranding implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    private String displayName;
    private String logoUrl;
    private String primaryColor;
    private String secondaryColor;
    private String accentColor;
}
