package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;


import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

@Entity
@Table(name = "\"User\"", indexes = @Index(name = "idx_user_society", columnList = "societyId")) // Use quotes for reserved keyword "User" in SQL Server
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class User implements UserDetails, TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email; // Use email as username

    @Column(nullable = false)
    private String password; // Store hashed password

    /** Optional phone number (E.164, e.g. +9198…), used for SMS/WhatsApp notifications. */
    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    /**
     * Tenant key: the id of the {@link HousingComplex} (a "society") this user belongs to.
     * Denormalized on the user so the tenant can be resolved cheaply on every request and
     * stamped onto new rows. Null for SUPER_ADMIN (platform-level, cross-tenant) users.
     */
    @Column(name = "societyId")
    private String societyId;

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<UnitResident> unitResidences; // Link to associations with Units


    // Define enums based on the schema and frontend expectations
    public enum Role {
        // SUPER_ADMIN  = platform owner (cross-tenant); SOCIETY_ADMIN = per-society admin.
        // ADMIN is retained for backward compatibility with existing data/authorization rules.
        SUPER_ADMIN, SOCIETY_ADMIN, ADMIN, STAFF, RESIDENT, // Ensure these match exactly (case-sensitive)
        // Finance & accounting roles (finance portal). What each may do is set per society in the
        // permission matrix (finance.model.Permission, finance.service.PermissionService).
        ACCOUNTANT, BILLING_USER, VIEWER
    }

    public enum Status {
        ACTIVE, INACTIVE
    }

    // UserDetails implementation
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        // Map each role to its granted authorities. SUPER_ADMIN and SOCIETY_ADMIN both carry
        // ROLE_ADMIN so existing admin-gated endpoints work unchanged; the difference between a
        // platform admin and a society admin is enforced by the tenant data filter, not here.
        List<GrantedAuthority> authorities = new ArrayList<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_" + role.name()));
        if (role == Role.SUPER_ADMIN || role == Role.SOCIETY_ADMIN) {
            authorities.add(new SimpleGrantedAuthority("ROLE_ADMIN"));
        }
        return authorities;
    }

    @Override
    public String getUsername() {
        return email; // Use email for login username
    }

    // Password getter is already provided by Lombok's @Data

    @Override
    public boolean isAccountNonExpired() {
        return true; // Or add logic based on your requirements
    }

    @Override
    public boolean isAccountNonLocked() {
        return true; // Or add logic for account locking (e.g., based on failed attempts)
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true; // Or add logic for password expiry
    }

    @Override
    public boolean isEnabled() {
        return status == Status.ACTIVE; // Account is enabled only if status is ACTIVE
    }
}
