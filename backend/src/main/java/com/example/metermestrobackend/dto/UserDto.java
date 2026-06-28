package com.example.metermestrobackend.dto;

import lombok.Data;

@Data
public class UserDto {
    private String id;
    private String name;
    private String email;
    private String phone;
    private String role; // Represent role as string (e.g., "ADMIN", "STAFF", "RESIDENT")
    private String status; // Represent status as string (e.g., "ACTIVE", "INACTIVE")
}
