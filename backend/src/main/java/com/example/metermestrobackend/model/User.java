package com.example.metermestrobackend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;


import java.util.Collection;
import java.util.Collections;
import java.util.List;

@Entity
@Table(name = "\"User\"") // Use quotes for reserved keyword "User" in SQL Server
@Data
@NoArgsConstructor
public class User implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email; // Use email as username

    @Column(nullable = false)
    private String password; // Store hashed password

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<UnitResident> unitResidences; // Link to associations with Units


    // Define enums based on the schema and frontend expectations
    public enum Role {
        ADMIN, STAFF, RESIDENT // Ensure these match exactly (case-sensitive)
    }

    public enum Status {
        ACTIVE, INACTIVE
    }

    // UserDetails implementation
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        // Prefix role with "ROLE_" for Spring Security convention
        // Ensure role.name() returns ADMIN, STAFF, RESIDENT
        return Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + role.name()));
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
