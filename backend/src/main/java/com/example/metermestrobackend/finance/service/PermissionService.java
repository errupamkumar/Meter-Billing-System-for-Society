package com.example.metermestrobackend.finance.service;

import com.example.metermestrobackend.finance.model.Permission;
import com.example.metermestrobackend.finance.model.RolePermission;
import com.example.metermestrobackend.finance.repository.RolePermissionRepository;
import com.example.metermestrobackend.service.SocietyConfigService;
import com.example.metermestrobackend.tenancy.FeatureKey;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Role → permission resolution for the finance module. Registered as bean "perm" so controllers
 * can write {@code @PreAuthorize("@perm.has('INVOICE_CREATE')")}.
 */
@Service("perm")
public class PermissionService {

    private final RolePermissionRepository repository;
    private final SocietyConfigService societyConfig;

    public PermissionService(RolePermissionRepository repository, SocietyConfigService societyConfig) {
        this.repository = repository;
        this.societyConfig = societyConfig;
    }

    /** The society can switch the whole finance module off (Admin → Society → Modules). */
    public boolean moduleEnabled() {
        return !Boolean.FALSE.equals(societyConfig.getEnabledFeatures().get(FeatureKey.ACCOUNTING));
    }

    /** Effective permissions of a role in the caller's society. */
    @Transactional(readOnly = true)
    public Set<Permission> effective(String role) {
        if (Permission.isFullAccess(role)) return EnumSet.allOf(Permission.class);
        if ("RESIDENT".equals(role) || role == null || role.isBlank()) return EnumSet.noneOf(Permission.class);
        EnumSet<Permission> result = EnumSet.noneOf(Permission.class);
        result.addAll(Permission.DEFAULTS.getOrDefault(role, Set.of()));
        String society = FinanceContext.society();
        for (RolePermission rp : repository.findBySocietyIdAndRole(society, role)) {
            if (rp.isGranted()) result.add(rp.getPermission());
            else result.remove(rp.getPermission());
        }
        return result;
    }

    public Set<Permission> mine() {
        if (com.example.metermestrobackend.security.TenantContext.getSocietyId() == null || !moduleEnabled()) {
            return EnumSet.noneOf(Permission.class);
        }
        return effective(FinanceContext.role());
    }

    /** Maintenance-billing permissions held by the caller, whether or not the accounting module is on. */
    public Set<Permission> billingMine() {
        if (com.example.metermestrobackend.security.TenantContext.getSocietyId() == null) return EnumSet.noneOf(Permission.class);
        Set<Permission> out = EnumSet.noneOf(Permission.class);
        out.addAll(effective(FinanceContext.role()));
        out.retainAll(Permission.MAINTENANCE);
        return out;
    }

    /** For @PreAuthorize on maintenance-billing endpoints (not gated by the accounting module). */
    public boolean billing(String permission) {
        Permission p = Permission.valueOf(permission);
        return Permission.MAINTENANCE.contains(p) && billingMine().contains(p);
    }

    /** For @PreAuthorize expressions. */
    public boolean has(String permission) {
        return mine().contains(Permission.valueOf(permission));
    }

    public void require(Permission permission) {
        if (!moduleEnabled()) throw new AccessDeniedException("The finance module is turned off for this society.");
        if (!mine().contains(permission)) {
            throw new AccessDeniedException("You do not have permission to " + permission.label().toLowerCase() + ".");
        }
    }

    /** The full matrix for the settings screen: role → permission → granted. */
    @Transactional(readOnly = true)
    public Map<String, Map<Permission, Boolean>> matrix() {
        Map<String, Map<Permission, Boolean>> out = new LinkedHashMap<>();
        for (String role : Permission.CONFIGURABLE_ROLES) {
            Set<Permission> eff = effective(role);
            Map<Permission, Boolean> row = new EnumMap<>(Permission.class);
            for (Permission p : Permission.values()) row.put(p, eff.contains(p));
            out.put(role, row);
        }
        return out;
    }

    @Transactional
    public Map<String, Map<Permission, Boolean>> set(String role, Permission permission, boolean granted) {
        if (!Arrays.asList(Permission.CONFIGURABLE_ROLES).contains(role)) {
            throw new IllegalArgumentException("Permissions for " + role + " cannot be changed.");
        }
        String society = FinanceContext.society();
        RolePermission rp = repository.findBySocietyIdAndRole(society, role).stream()
                .filter(r -> r.getPermission() == permission).findFirst().orElseGet(() -> {
                    RolePermission n = new RolePermission();
                    n.setSocietyId(society);
                    n.setRole(role);
                    n.setPermission(permission);
                    return n;
                });
        rp.setGranted(granted);
        repository.save(rp);
        return matrix();
    }

    @Transactional
    public Map<String, Map<Permission, Boolean>> resetDefaults() {
        repository.deleteAll(repository.findBySocietyId(FinanceContext.society()));
        return matrix();
    }
}
