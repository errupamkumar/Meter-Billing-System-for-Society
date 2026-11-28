package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class CreateUserDto {

    @NotBlank(message = "Name is required.")
    private String name;

    @NotBlank(message = "Email is required.")
    @Email(message = "Email should be valid.")
    private String email;

    @NotBlank(message = "Password is required.")
    @Size(min = 6, message = "Password must be at least 6 characters long.")
    private String password;

    /** Optional phone (E.164) for SMS/WhatsApp notifications. */
    private String phone;

    @NotBlank(message = "Role is required.")
    @Pattern(regexp = "ADMIN|STAFF|RESIDENT|ACCOUNTANT|BILLING_USER|VIEWER", message = "Role must be ADMIN, STAFF, RESIDENT, ACCOUNTANT, BILLING_USER or VIEWER.") // Validate against enum values
    private String role;

    @NotBlank(message = "Status is required.")
    @Pattern(regexp = "ACTIVE|INACTIVE", message = "Status must be ACTIVE or INACTIVE.") // Validate against enum values
    private String status;
}
