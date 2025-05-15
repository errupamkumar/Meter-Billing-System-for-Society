
package com.example.metermestrobackend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ApiKeyDetailsDto {
    private String id;
    private String name;
    private String keyPrefix;
    private List<String> scopes;
    private String userId; // Optional, could be null for system keys
    private String userName; // Denormalized
    private LocalDateTime createdAt;
    private LocalDateTime lastUsedAt;
    private LocalDateTime expiresAt;
    private boolean isActive;
}
