package com.example.metermestrobackend.service.notification;

import org.springframework.stereotype.Component;

/** Real PUSH channel: delivers a Web Push to the user's subscribed browsers via {@link WebPushService}. */
@Component
public class PushChannelSender implements ChannelSender {

    private final WebPushService webPushService;

    public PushChannelSender(WebPushService webPushService) {
        this.webPushService = webPushService;
    }

    @Override
    public NotificationChannel channel() {
        return NotificationChannel.PUSH;
    }

    @Override
    public void send(NotificationMessage message) {
        webPushService.sendToUser(message.userId(), message.title(), message.body());
    }
}
