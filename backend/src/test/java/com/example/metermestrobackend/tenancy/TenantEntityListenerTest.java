package com.example.metermestrobackend.tenancy;

import com.example.metermestrobackend.model.Amenity;
import com.example.metermestrobackend.security.TenantContext;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifies the write-side of tenant isolation: new {@link TenantOwned} rows are stamped with the
 * current society, and an already-set society is never overwritten. (The read-side filter is an
 * integration concern verified against the running app.)
 */
class TenantEntityListenerTest {

    private final TenantEntityListener listener = new TenantEntityListener();

    @AfterEach
    void clearContext() {
        TenantContext.clear();
    }

    @Test
    void stampsCurrentSocietyOnInsert() {
        TenantContext.setSocietyId("soc-a");
        Amenity amenity = new Amenity(); // TenantOwned, societyId initially null
        listener.setTenantOnPersist(amenity);
        assertEquals("soc-a", amenity.getSocietyId());
    }

    @Test
    void doesNotOverwriteAnExistingSociety() {
        TenantContext.setSocietyId("soc-a");
        Amenity amenity = new Amenity();
        amenity.setSocietyId("soc-b"); // e.g. super-admin acting on a specific society
        listener.setTenantOnPersist(amenity);
        assertEquals("soc-b", amenity.getSocietyId());
    }

    @Test
    void refusesToLoadAnotherSocietysRow() {
        TenantContext.setSocietyId("soc-a");
        TenantContext.setRole("SOCIETY_ADMIN");
        Amenity other = new Amenity();
        other.setSocietyId("soc-b");
        assertThrows(TenantEntityListener.CrossTenantAccessException.class, () -> listener.guardTenant(other));

        Amenity mine = new Amenity();
        mine.setSocietyId("soc-a");
        assertDoesNotThrow(() -> listener.guardTenant(mine));
    }

    @Test
    void globalRowsSystemJobsAndSuperAdminsAreNotRestricted() {
        Amenity other = new Amenity();
        other.setSocietyId("soc-b");
        assertDoesNotThrow(() -> listener.guardTenant(other), "no request tenant: system job, webhook, sign-in");

        TenantContext.setSocietyId("soc-a");
        Amenity global = new Amenity(); // no society
        assertDoesNotThrow(() -> listener.guardTenant(global));

        TenantContext.setRole("SUPER_ADMIN");
        assertDoesNotThrow(() -> listener.guardTenant(other));
        assertDoesNotThrow(() -> listener.guardTenant("not a tenant-owned entity"));
    }

    @Test
    void superAdminIsFlaggedCrossTenant() {
        TenantContext.setRole("SUPER_ADMIN");
        assertTrue(TenantContext.isSuperAdmin());
        TenantContext.setRole("SOCIETY_ADMIN");
        assertFalse(TenantContext.isSuperAdmin());
    }
}
