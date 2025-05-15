package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.CreateUserDto; // Import Create DTO
import com.example.metermestrobackend.dto.UpdateUserDto; // Import Update DTO
import com.example.metermestrobackend.dto.UserDto;
import com.example.metermestrobackend.model.User;
import org.mapstruct.*; // Import BeanMapping and NullValuePropertyMappingStrategy

import java.util.List;

@Mapper(componentModel = "spring")
public interface UserMapper {

    // Map Role and Status enums to String for the DTO
    @Mapping(target = "role", source = "role", qualifiedByName = "roleToString")
    @Mapping(target = "status", source = "status", qualifiedByName = "statusToString")
    UserDto toDto(User user);

    List<UserDto> toDto(List<User> users);

    // Map Create DTO to Entity
    @Mapping(target = "id", ignore = true) // ID is generated
    @Mapping(target = "password", ignore = true) // Password handled separately by service (hashing)
    @Mapping(target = "unitResidences", ignore = true) // Relationships handled separately
    @Mapping(target = "role", source = "role", qualifiedByName = "stringToRole") // Convert string back to enum
    @Mapping(target = "status", source = "status", qualifiedByName = "stringToStatus") // Convert string back to enum
    User createDtoToEntity(CreateUserDto dto);

    // Map Update DTO to Entity (merging into existing entity)
    @Mapping(target = "password", ignore = true) // Password updates typically handled separately/securely
    @Mapping(target = "unitResidences", ignore = true) // Relationships handled separately
    @Mapping(target = "role", source = "role", qualifiedByName = "stringToRole")
    @Mapping(target = "status", source = "status", qualifiedByName = "stringToStatus")
    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE) // Ignore nulls from DTO
    void updateEntityFromDto(UpdateUserDto dto, @MappingTarget User entity);

    // --- Qualified Name Helpers ---

    @Named("roleToString")
    default String roleToString(User.Role role) {
        return role != null ? role.name() : null;
    }

    @Named("statusToString")
    default String statusToString(User.Status status) {
        return status != null ? status.name() : null;
    }

    @Named("stringToRole")
    default User.Role stringToRole(String role) {
        if (role == null) return null;
        try {
            return User.Role.valueOf(role.toUpperCase()); // Convert string to enum, handle case
        } catch (IllegalArgumentException e) {
            // Handle invalid role string if necessary (e.g., return default or throw exception)
            return null; // Or throw new IllegalArgumentException("Invalid role: " + role);
        }
    }

    @Named("stringToStatus")
    default User.Status stringToStatus(String status) {
        if (status == null) return null;
        try {
            return User.Status.valueOf(status.toUpperCase()); // Convert string to enum, handle case
        } catch (IllegalArgumentException e) {
            return null; // Or throw new IllegalArgumentException("Invalid status: " + status);
        }
    }
}
