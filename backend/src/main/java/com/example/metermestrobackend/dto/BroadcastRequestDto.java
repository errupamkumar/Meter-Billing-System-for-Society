package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.service.notification.NotificationCategory;
import com.example.metermestrobackend.service.notification.NotificationChannel;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.Set;

/** A society admin's request to broadcast a message to all members over selected channels. */
@Data
public class BroadcastRequestDto {

    @NotEmpty(message = "title is required.")
    private String title;

    @NotEmpty(message = "message is required.")
    private String message;

    private NotificationCategory category = NotificationCategory.GENERAL;

    /** Channels to deliver over; defaults to in-app if omitted. */
    private Set<NotificationChannel> channels = Set.of(NotificationChannel.IN_APP);
}
