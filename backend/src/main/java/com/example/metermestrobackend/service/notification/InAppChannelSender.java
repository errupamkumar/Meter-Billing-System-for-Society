package com.example.metermestrobackend.service.notification;

import com.example.metermestrobackend.dto.NotificationDto;
import com.example.metermestrobackend.service.SseNotificationService;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.UUID;

/** Real in-app delivery: pushes to the user's live SSE stream. */
@Component
public class InAppChannelSender implements ChannelSender {

    private final SseNotificationService sseNotificationService;

    public InAppChannelSender(SseNotificationService sseNotificationService) {
        this.sseNotificationService = sseNotificationService;
    }

    @Override
    public NotificationChannel channel() {
        return NotificationChannel.IN_APP;
    }

    @Override
    public void send(NotificationMessage message) {
        NotificationDto dto = new NotificationDto();
        dto.setId(UUID.randomUUID().toString());
        dto.setTitle(message.title());
        dto.setMessage(message.body());
        dto.setCreatedAt(LocalDateTime.now());
        sseNotificationService.sendNotificationToUser(message.userId(), dto);
    }
}
