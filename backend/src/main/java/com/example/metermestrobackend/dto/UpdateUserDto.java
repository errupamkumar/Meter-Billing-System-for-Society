package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class UpdateUserDto {

    @NotBlank(message = "User ID is required.")
    private String id; // ID is required to identify the user to update

    @NotBlank(message = "Name is required.")
    private String name;

    @NotBlank(message = "Email is required.")
    @Email(message = "Email should be valid.")
    private String email;

    @NotBlank(message = "Role is required.")
    @Pattern(regexp = "ADMIN|STAFF|RESIDENT", message = "Role must be ADMIN, STAFF, or RESIDENT.")
    private String role;

    @NotBlank(message = "Status is required.")
    @Pattern(regexp = "ACTIVE|INACTIVE", message = "Status must be ACTIVE or INACTIVE.")
    private String status;

    // Password is intentionally excluded. Password changes should ideally have a separate endpoint/process.
}
