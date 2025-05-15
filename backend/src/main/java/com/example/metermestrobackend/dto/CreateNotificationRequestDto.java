package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.Notification;
import com.example.metermestrobackend.model.User;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateNotificationRequestDto {

    @NotBlank(message = "Title is required.")
    @Size(max = 255, message = "Title cannot exceed 255 characters.")
    private String title;

    @NotBlank(message = "Message is required.")
    private String message;

    @NotNull(message = "Target type is required.")
    private Notification.TargetType targetType;

    // Optional: Only one of these should typically be provided based on targetType
    private String targetUserId; // For TargetType.USER
    private String targetBuildingId; // For TargetType.BUILDING
    private String targetComplexId; // For TargetType.COMPLEX
    private User.Role targetRole; // For TargetType.ROLE

    // No need for scheduledAt or senderId here, sender is from context, schedule is advanced
}
