package com.example.metermestrobackend.service.notification;

/**
 * Strategy for delivering a {@link NotificationMessage} over one {@link NotificationChannel}.
 * Add a new channel by adding an implementation; the {@link NotificationDispatcher} discovers it
 * automatically. Mirrors the existing integration-strategy pattern used elsewhere.
 */
public interface ChannelSender {

    NotificationChannel channel();

    void send(NotificationMessage message);
}
