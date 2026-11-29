package com.example.metermestrobackend.tenancy;

import com.example.metermestrobackend.security.TenantContext;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import org.springframework.security.access.AccessDeniedException;

/**
 * JPA entity listener for every {@link TenantOwned} entity.
 *
 * <ul>
 *   <li>On insert it stamps the current request's societyId, so callers never have to remember to
 *       set it. An explicit societyId (a SUPER_ADMIN acting on a society, a global row) is kept.</li>
 *   <li>On load and update it refuses a row that belongs to a different society than the signed-in
 *       user. The Hibernate tenant filter already hides such rows from queries; this second line of
 *       defence also covers {@code findById}, which bypasses filters, so a guessed ID can never read
 *       or change another society's data.</li>
 * </ul>
 *
 * Rows with no society (global configuration), requests with no tenant (system jobs, webhooks,
 * sign-in) and platform super admins are not restricted.
 */
public class TenantEntityListener {

    @PrePersist
    public void setTenantOnPersist(Object entity) {
        if (entity instanceof TenantOwned tenantOwned && tenantOwned.getSocietyId() == null) {
            tenantOwned.setSocietyId(TenantContext.getSocietyId());
        }
    }

    @PostLoad
    @PreUpdate
    public void guardTenant(Object entity) {
        if (entity instanceof TenantOwned tenantOwned) {
            check(tenantOwned.getSocietyId(), TenantContext.getSocietyId(), TenantContext.isSuperAdmin());
        }
    }

    /** Throws when a row of one society is touched by a request scoped to another. */
    static void check(String rowSociety, String requestSociety, boolean superAdmin) {
        if (superAdmin || rowSociety == null || requestSociety == null) return;
        if (!rowSociety.equals(requestSociety)) {
            throw new CrossTenantAccessException();
        }
    }

    /** Raised when a request tries to read or change another society's record. Answered with 403. */
    public static class CrossTenantAccessException extends AccessDeniedException {
        public CrossTenantAccessException() {
            super("This record belongs to another society.");
        }
    }
}
