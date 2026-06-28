package com.example.metermestrobackend.service.notification;

/** A channel-agnostic message to deliver to one recipient. */
public record NotificationMessage(
        String userId,
        String userEmail,
        String userPhone,
        String title,
        String body,
        NotificationCategory category
) {
}
