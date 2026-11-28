package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.security.JwtUtil;
import lombok.Data;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotEmpty;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private JwtUtil jwtUtil;

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody LoginRequest loginRequest) {

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getEmail(),
                        loginRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        // Authentication successful, generate JWT
        final UserDetails userDetails = (UserDetails) authentication.getPrincipal();
        final String jwt = jwtUtil.generateToken(userDetails);

        User user = (User) userDetails; // Cast to get full user details
        Map<String, Object> response = new HashMap<>();
        response.put("token", jwt); // Return the JWT token
        response.put("userId", user.getId());
        response.put("email", user.getEmail());
        response.put("name", user.getName());
        response.put("societyId", user.getSocietyId()); // Tenant the user belongs to (null for SUPER_ADMIN)
        // Return a single "portal" role the frontend routes on. SUPER_ADMIN/SOCIETY_ADMIN/ADMIN all
        // use the admin portal. (Don't join authorities — admins now carry both their role and ROLE_ADMIN.)
        response.put("role", portalRole(user.getRole()));
        response.put("status", user.getStatus());

        return ResponseEntity.ok(response);
    }

    /** Maps a user's role to the single portal the frontend routes on. */
    private static String portalRole(User.Role role) {
        return switch (role) {
            case STAFF -> "staff";
            case RESIDENT -> "resident";
            case ACCOUNTANT, BILLING_USER, VIEWER -> "finance";
            default -> "admin"; // SUPER_ADMIN, SOCIETY_ADMIN, ADMIN → admin portal
        };
    }

    @Data
    static class LoginRequest {
        @NotEmpty(message = "Email is required.")
        @Email(message = "Email should be valid.")
        private String email;

        @NotEmpty(message = "Password is required.")
        private String password;
    }

    // Define AuthResponse if needed, or use Map as above
    // @Data
    // static class AuthResponse {
    //     private String token;
    //     private String userId;
    //     private String email;
    //     private String name;
    //     private String role;
    //     private User.Status status;
    // }
}
