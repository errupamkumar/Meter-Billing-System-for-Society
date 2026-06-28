package com.example.metermestrobackend.security;

/**
 * Holds the current request's tenant (society) and role in a thread-local so any layer
 * (services, repositories, Hibernate filters) can resolve "which society is this request
 * acting on" without threading it through every method signature.
 *
 * <p>Populated by {@link JwtRequestFilter} from the authenticated JWT and cleared at the end
 * of the request. A {@code null} societyId means either an unauthenticated request or a
 * platform-level {@code SUPER_ADMIN} who is intentionally cross-tenant.</p>
 */
public final class TenantContext {

    private static final ThreadLocal<String> CURRENT_SOCIETY = new ThreadLocal<>();
    private static final ThreadLocal<String> CURRENT_ROLE = new ThreadLocal<>();

    private TenantContext() {
    }

    public static void setSocietyId(String societyId) {
        CURRENT_SOCIETY.set(societyId);
    }

    public static String getSocietyId() {
        return CURRENT_SOCIETY.get();
    }

    public static void setRole(String role) {
        CURRENT_ROLE.set(role);
    }

    public static String getRole() {
        return CURRENT_ROLE.get();
    }

    /** Platform-level users see across all societies and bypass tenant scoping. */
    public static boolean isSuperAdmin() {
        return "SUPER_ADMIN".equals(CURRENT_ROLE.get());
    }

    /** Remove all thread-local state. MUST be called at the end of every request. */
    public static void clear() {
        CURRENT_SOCIETY.remove();
        CURRENT_ROLE.remove();
    }
}
