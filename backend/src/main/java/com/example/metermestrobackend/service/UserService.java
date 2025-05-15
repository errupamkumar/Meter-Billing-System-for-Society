package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.CreateUserDto; // Import Create DTO
import com.example.metermestrobackend.dto.UpdateUserDto; // Import Update DTO
import com.example.metermestrobackend.dto.UserDto;
import com.example.metermestrobackend.mapper.UserMapper;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder; // Import PasswordEncoder
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserMapper userMapper;

    @Autowired
    private PasswordEncoder passwordEncoder; // Inject PasswordEncoder

    @Transactional(readOnly = true)
    public List<UserDto> findAllUsers() {
        log.debug("Fetching all users from repository");
        List<User> users = userRepository.findAll();
        return users.stream()
                .map(userMapper::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Optional<UserDto> findUserById(String id) {
        log.debug("Fetching user by ID: {}", id);
        return userRepository.findById(id).map(userMapper::toDto);
    }

    @Transactional(readOnly = true)
    public Optional<UserDto> findUserByEmail(String email) {
        log.debug("Fetching user by email: {}", email);
        return userRepository.findByEmail(email).map(userMapper::toDto);
    }

    @Transactional
    public UserDto createUser(CreateUserDto dto) {
        log.info("Creating user with email: {}", dto.getEmail());
        // Check if email already exists
        if (userRepository.existsByEmail(dto.getEmail())) {
            log.warn("Attempt to create user with existing email: {}", dto.getEmail());
            throw new IllegalArgumentException("Email address already in use.");
        }

        User user = userMapper.createDtoToEntity(dto); // Use mapper
        user.setPassword(passwordEncoder.encode(dto.getPassword())); // Hash password

        User savedUser = userRepository.save(user);
        log.info("User created successfully with ID: {}", savedUser.getId());
        return userMapper.toDto(savedUser);
    }

    @Transactional
    public Optional<UserDto> updateUser(UpdateUserDto dto) {
        log.info("Updating user with ID: {}", dto.getId());
        return userRepository.findById(dto.getId()).map(existingUser -> {
            log.debug("Found existing user: {}", existingUser.getEmail());

            // Check if email is being changed and if the new email already exists
            if (!existingUser.getEmail().equalsIgnoreCase(dto.getEmail()) && userRepository.existsByEmail(dto.getEmail())) {
                log.warn("Attempt to update user {} with existing email: {}", dto.getId(), dto.getEmail());
                throw new IllegalArgumentException("Email address already in use by another account.");
            }

            // Use mapper to update fields (excluding password)
            userMapper.updateEntityFromDto(dto, existingUser);

            // Note: Password changes should typically be handled via a separate, dedicated endpoint for security reasons.
            // If you need to update password here, add password fields to UpdateUserDto and uncomment:
            // if (dto.getPassword() != null && !dto.getPassword().isEmpty()) {
            //    existingUser.setPassword(passwordEncoder.encode(dto.getPassword()));
            //    log.debug("User {} password updated.", dto.getId());
            // }

            User updatedUser = userRepository.save(existingUser);
            log.info("User {} updated successfully.", updatedUser.getId());
            return userMapper.toDto(updatedUser);
        });
    }

    @Transactional
    public boolean deleteUser(String id) {
        log.info("Attempting to delete user with ID: {}", id);
        if (userRepository.existsById(id)) {
            // Consider related entities (UnitResident, MeterReading 'enteredBy', Payment 'receivedBy')
            // Depending on requirements, you might need to handle these relationships before deleting.
            // E.g., set related fields to null, delete related records, or prevent deletion if dependencies exist.
            try {
                userRepository.deleteById(id);
                log.info("User deleted successfully: {}", id);
                return true;
            } catch (Exception e) { // Catch potential constraint violations
                log.error("Error deleting user {}: Cannot delete due to existing references.", id, e);
                // Consider throwing a custom exception or returning false with a specific message
                throw new IllegalStateException("Cannot delete user. User is referenced in other records (e.g., readings, payments, unit assignments).");
            }
        } else {
            log.warn("User not found for deletion with ID: {}", id);
            return false;
        }
    }

}
