package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.CreateUserDto; // Import Create DTO
import com.example.metermestrobackend.dto.UpdateUserDto; // Import Update DTO
import com.example.metermestrobackend.dto.UserDto;
import com.example.metermestrobackend.service.UserService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users") // Base path for user operations
@PreAuthorize("hasRole('ADMIN')") // Generally, only Admins manage users directly
public class UserController {

    private static final Logger log = LoggerFactory.getLogger(UserController.class);

    @Autowired
    private UserService userService;

    // Endpoint to get all users
    @GetMapping
    public ResponseEntity<List<UserDto>> getAllUsers() {
        log.info("GET /api/users called");
        List<UserDto> users = userService.findAllUsers();
        log.info("Returning {} users", users.size());
        return ResponseEntity.ok(users);
    }

    // Endpoint to get a single user by ID
    @GetMapping("/{id}")
    public ResponseEntity<UserDto> getUserById(@PathVariable String id) {
        log.info("GET /api/users/{} called", id);
        return userService.findUserById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Endpoint for creating a new user
    @PostMapping
    public ResponseEntity<UserDto> createUser(@Valid @RequestBody CreateUserDto createUserDto) {
        log.info("POST /api/users called with data: {}", createUserDto);
        try {
            UserDto createdUser = userService.createUser(createUserDto);
            log.info("User created successfully with ID: {}", createdUser.getId());
            return new ResponseEntity<>(createdUser, HttpStatus.CREATED);
        } catch (IllegalArgumentException e) { // Catch potential duplicate email errors
            log.warn("Error creating user: {}", e.getMessage());
            return ResponseEntity.badRequest().body(null); // Consider returning a specific error DTO
        } catch (Exception e) {
            log.error("Unexpected error creating user: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().body(null);
        }
    }

    // Endpoint for updating an existing user
    @PutMapping("/{id}")
    public ResponseEntity<UserDto> updateUser(@PathVariable String id, @Valid @RequestBody UpdateUserDto updateUserDto) {
        log.info("PUT /api/users/{} called with data: {}", id, updateUserDto);
        if (!id.equals(updateUserDto.getId())) {
            log.warn("Path ID {} does not match body ID {}", id, updateUserDto.getId());
            return ResponseEntity.badRequest().build();
        }

        try {
            return userService.updateUser(updateUserDto)
                    .map(updatedUser -> {
                        log.info("User updated successfully: {}", updatedUser.getId());
                        return ResponseEntity.ok(updatedUser);
                    })
                    .orElseGet(() -> {
                        log.warn("User not found for update with ID: {}", id);
                        return ResponseEntity.notFound().build();
                    });
        } catch (IllegalArgumentException e) { // Catch potential duplicate email on update
            log.warn("Error updating user {}: {}", id, e.getMessage());
            return ResponseEntity.badRequest().body(null);
        } catch (Exception e) {
            log.error("Unexpected error updating user {}: {}", id, e.getMessage(), e);
            return ResponseEntity.internalServerError().body(null);
        }
    }

    // Endpoint for deleting a user
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable String id) {
        log.info("DELETE /api/users/{} called", id);
        boolean deleted = userService.deleteUser(id);
        if (deleted) {
            log.info("User deleted successfully: {}", id);
            return ResponseEntity.noContent().build();
        } else {
            log.warn("User not found for deletion with ID: {}", id);
            return ResponseEntity.notFound().build();
        }
    }
}
