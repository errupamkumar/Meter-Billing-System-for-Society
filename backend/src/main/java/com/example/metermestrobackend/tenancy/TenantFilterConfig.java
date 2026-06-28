package com.example.metermestrobackend.tenancy;

import com.example.metermestrobackend.security.TenantContext;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.hibernate.Session;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.context.annotation.Configuration;
import org.springframework.orm.jpa.EntityManagerHolder;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Enables the Hibernate {@code tenantFilter} for the current request so every read of a
 * {@code TenantOwned} entity is automatically scoped to the caller's society.
 *
 * <p>Runs as a Spring MVC {@link HandlerInterceptor} after open-session-in-view (OSIV) has bound
 * the request's {@link EntityManager}. We enable the filter on that exact bound EntityManager —
 * retrieved from {@link TransactionSynchronizationManager} keyed by the {@link EntityManagerFactory}
 * — because that is the session repositories actually query through. (Enabling it on a plain
 * {@code @PersistenceContext} proxy can target a throwaway session instead.)</p>
 *
 * <p>SUPER_ADMIN requests and requests with no resolved society leave the filter disabled
 * (cross-tenant / unauthenticated paths such as login).</p>
 */
@Configuration
public class TenantFilterConfig implements WebMvcConfigurer, HandlerInterceptor {

    public static final String FILTER_NAME = "tenantFilter";
    public static final String PARAM_NAME = "societyId";

    private static final Logger log = LoggerFactory.getLogger(TenantFilterConfig.class);

    private final EntityManagerFactory entityManagerFactory;

    public TenantFilterConfig(EntityManagerFactory entityManagerFactory) {
        this.entityManagerFactory = entityManagerFactory;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        // Run LAST so the open-session-in-view interceptor has already bound the request's
        // EntityManager by the time we enable the filter on it.
        registry.addInterceptor(this).order(Ordered.LOWEST_PRECEDENCE);
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String societyId = TenantContext.getSocietyId();
        if (TenantContext.isSuperAdmin() || societyId == null) {
            return true; // cross-tenant or unauthenticated: no scoping
        }
        EntityManager boundEm = boundEntityManager();
        if (boundEm == null) {
            log.warn("[tenant] no bound EntityManager (is open-in-view enabled?); filter NOT applied for society {}", societyId);
            return true;
        }
        try {
            boundEm.unwrap(Session.class).enableFilter(FILTER_NAME).setParameter(PARAM_NAME, societyId);
        } catch (Exception e) {
            log.error("Failed to enable tenant filter for society {}: {}", societyId, e.getMessage(), e);
        }
        return true;
    }

    /** The OSIV-bound EntityManager for this request, or null if none is bound. */
    private EntityManager boundEntityManager() {
        Object resource = TransactionSynchronizationManager.getResource(entityManagerFactory);
        if (resource instanceof EntityManagerHolder holder) {
            return holder.getEntityManager();
        }
        return null;
    }
}
