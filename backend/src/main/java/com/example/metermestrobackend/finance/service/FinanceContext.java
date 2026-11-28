package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.security.SecurityUtils;
import com.example.metermestrobackend.security.TenantContext;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.EntityNotFoundException;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Request helpers shared by the finance services. */
public final class FinanceContext {

    private FinanceContext() {
    }

    /** The caller's society; finance always works inside one society. */
    public static String society() {
        String id = TenantContext.getSocietyId();
        if (id == null) {
            throw new IllegalArgumentException("Finance works inside a society. Sign in with a society account.");
        }
        return id;
    }

    public static String role() {
        String r = TenantContext.getRole();
        return r == null ? "" : r;
    }

    public static String userName() {
        User u = SecurityUtils.getCurrentUser();
        return u == null ? "System" : u.getName();
    }

    /**
     * Lookups by id bypass Hibernate filters, so every finance read by id checks the society too.
     * A row from another society is reported as not found (it must not be disclosed).
     */
    public static <T extends TenantOwned> T owned(T entity, String what) {
        if (entity == null || !society().equals(entity.getSocietyId())) {
            throw new EntityNotFoundException(what + " not found");
        }
        return entity;
    }

    public static BigDecimal money(BigDecimal v) {
        return (v == null ? BigDecimal.ZERO : v).setScale(2, RoundingMode.HALF_UP);
    }

    public static boolean positive(BigDecimal v) {
        return v != null && v.signum() > 0;
    }
}
