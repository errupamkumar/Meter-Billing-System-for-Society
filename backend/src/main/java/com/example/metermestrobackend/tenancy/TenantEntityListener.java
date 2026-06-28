package com.example.metermestrobackend.tenancy;

import com.example.metermestrobackend.security.TenantContext;
import jakarta.persistence.PrePersist;

/**
 * JPA entity listener that stamps the current request's societyId onto any {@link TenantOwned}
 * entity at insert time, so callers never have to remember to set it. If the entity already has
 * a societyId (e.g. set explicitly by a SUPER_ADMIN acting on a specific society, or a global
 * config row), the existing value is preserved.
 */
public class TenantEntityListener {

    @PrePersist
    public void setTenantOnPersist(Object entity) {
        if (entity instanceof TenantOwned tenantOwned && tenantOwned.getSocietyId() == null) {
            tenantOwned.setSocietyId(TenantContext.getSocietyId());
        }
    }
}
