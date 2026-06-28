/**
 * Declares the Hibernate tenant filter shared by all {@code TenantOwned} entities.
 * The filter is enabled per request (with the current society) by
 * {@code com.example.metermestrobackend.tenancy.TenantFilterConfig}.
 */
@org.hibernate.annotations.FilterDef(
        name = "tenantFilter",
        parameters = @org.hibernate.annotations.ParamDef(name = "societyId", type = String.class)
)
package com.example.metermestrobackend.model;
