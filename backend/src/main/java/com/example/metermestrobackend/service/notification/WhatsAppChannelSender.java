package com.example.metermestrobackend.service.notification;

import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Real WhatsApp delivery via Twilio's WhatsApp channel (same Message API with a {@code whatsapp:}
 * address prefix). Sends when Twilio credentials and a WhatsApp sender number are configured and
 * the recipient has a phone; otherwise logs (graceful no-op in dev).
 */
@Component
public class WhatsAppChannelSender implements ChannelSender {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppChannelSender.class);

    @Value("${twilio.account-sid:}")
    private String accountSid;
    @Value("${twilio.auth-token:}")
    private String authToken;
    @Value("${twilio.whatsapp-from:}")
    private String whatsappFrom;

    private volatile boolean initialized = false;

    @Override
    public NotificationChannel channel() {
        return NotificationChannel.WHATSAPP;
    }

    @Override
    public void send(NotificationMessage message) {
        if (accountSid.isBlank() || authToken.isBlank() || whatsappFrom.isBlank()
                || message.userPhone() == null || message.userPhone().isBlank()) {
            log.info("[WhatsApp not configured / no phone] would send to {}: {} — {}",
                    message.userPhone(), message.title(), message.body());
            return;
        }
        try {
            if (!initialized) {
                synchronized (this) {
                    if (!initialized) {
                        Twilio.init(accountSid, authToken);
                        initialized = true;
                    }
                }
            }
            Message.creator(
                    new PhoneNumber("whatsapp:" + message.userPhone()),
                    new PhoneNumber("whatsapp:" + whatsappFrom),
                    message.title() + ": " + message.body()).create();
            log.info("WhatsApp sent to {}", message.userPhone());
        } catch (Exception e) {
            log.warn("WhatsApp to {} failed: {}", message.userPhone(), e.getMessage());
        }
    }
}
