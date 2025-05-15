package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.Notification;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class NotificationDto {
    private String id;
    private String title;
    private String message;
    private String senderName;
    private LocalDateTime createdAt;
    private boolean read; // Changed from isRead
    private String targetDescription; // e.g., "Building A", "All Residents", "User: John Doe"
    private Notification.TargetType targetType;
    private String targetId; // If applicable (userId, buildingId, complexId)
}

