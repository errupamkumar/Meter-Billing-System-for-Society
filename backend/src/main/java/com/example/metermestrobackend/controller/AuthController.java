package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.model.User;
import lombok.Data;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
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

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody LoginRequest loginRequest) {

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getEmail(),
                        loginRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        // Authentication successful
        // In a real application, you would typically generate a JWT token here and return it.
        // For now, just return success and user details (excluding password).

        User userDetails = (User) authentication.getPrincipal();
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Login successful");
        response.put("userId", userDetails.getId());
        response.put("email", userDetails.getEmail());
        response.put("name", userDetails.getName());
        // Extract role name without "ROLE_" prefix
        response.put("role", userDetails.getAuthorities().stream()
                         .map(GrantedAuthority::getAuthority)
                         .map(role -> role.replace("ROLE_", "").toLowerCase())
                         .collect(Collectors.joining()));
        response.put("status", userDetails.getStatus());

        return ResponseEntity.ok(response);
    }

    @Data
    static class LoginRequest {
        @NotEmpty(message = "Email is required.")
        @Email(message = "Email should be valid.")
        private String email;

        @NotEmpty(message = "Password is required.")
        private String password;

        // Role validation might not be strictly needed here if backend handles it,
        // but including for completeness if frontend sends it.
        // @NotEmpty(message = "Role is required.")
        // private String role; // This might not be needed if we trust the email/password combo
    }
}
