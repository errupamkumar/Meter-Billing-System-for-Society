package com.example.metermestrobackend.tenancy;

/**
 * Marks a JPA entity as belonging to a single society (tenant). Entities implementing this
 * interface are automatically:
 * <ul>
 *   <li>stamped with the current request's societyId on insert ({@link TenantEntityListener}), and</li>
 *   <li>filtered by societyId on read when the tenant filter is enabled ({@link TenantFilterConfig}).</li>
 * </ul>
 *
 * <p>The societyId is the id of the owning {@code HousingComplex}.</p>
 */
public interface TenantOwned {

    String getSocietyId();

    void setSocietyId(String societyId);
}
