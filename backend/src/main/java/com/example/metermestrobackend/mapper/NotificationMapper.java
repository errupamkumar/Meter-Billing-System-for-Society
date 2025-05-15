package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.NotificationDto;
import com.example.metermestrobackend.model.Notification;
import com.example.metermestrobackend.model.UserNotificationStatus;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Named;

@Mapper(componentModel = "spring")
public interface NotificationMapper {

    @Mapping(source = "notification.id", target = "id")
    @Mapping(source = "notification.title", target = "title")
    @Mapping(source = "notification.message", target = "message")
    @Mapping(source = "notification.sender.name", target = "senderName")
    @Mapping(source = "notification.createdAt", target = "createdAt")
    @Mapping(source = "userNotificationStatus.read", target = "read") // Changed target from isRead to read
    @Mapping(source = "notification.targetType", target = "targetType")
    @Mapping(source = "notification.targetId", target = "targetId")
    @Mapping(target = "targetDescription", source = "notification", qualifiedByName = "mapTargetDescription")
    NotificationDto toDto(Notification notification, UserNotificationStatus userNotificationStatus);


    @Named("mapTargetDescription")
    default String mapTargetDescription(Notification notification) {
        if (notification == null) {
            return "N/A";
        }
        switch (notification.getTargetType()) {
            case USER:
                return "User: " + (notification.getTargetId() != null ? notification.getTargetId() : "Unknown"); // Ideally fetch user name
            case BUILDING:
                return "Building: " + (notification.getTargetId() != null ? notification.getTargetId() : "Unknown"); // Ideally fetch building name
            case COMPLEX:
                return "Complex: " + (notification.getTargetId() != null ? notification.getTargetId() : "Unknown"); // Ideally fetch complex name
            case ROLE:
                return "Role: " + (notification.getTargetRole() != null ? notification.getTargetRole().name() : "Unknown");
            case ALL_RESIDENTS:
                return "All Residents";
            case ALL_STAFF:
                return "All Staff";
            case GLOBAL:
                return "All Users";
            default:
                return "Unknown Target";
        }
    }
}

