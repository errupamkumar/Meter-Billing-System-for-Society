package com.example.metermestrobackend.service.notification;

import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Real SMS delivery via Twilio. Sends when Twilio credentials and a sender number are configured
 * and the recipient has a phone; otherwise logs (graceful no-op in dev). Wiring Twilio is purely
 * configuration (TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM) — no code change.
 */
@Component
public class SmsChannelSender implements ChannelSender {

    private static final Logger log = LoggerFactory.getLogger(SmsChannelSender.class);

    @Value("${twilio.account-sid:}")
    private String accountSid;
    @Value("${twilio.auth-token:}")
    private String authToken;
    @Value("${twilio.from-number:}")
    private String fromNumber;

    private volatile boolean initialized = false;

    @Override
    public NotificationChannel channel() {
        return NotificationChannel.SMS;
    }

    @Override
    public void send(NotificationMessage message) {
        if (accountSid.isBlank() || authToken.isBlank() || fromNumber.isBlank()
                || message.userPhone() == null || message.userPhone().isBlank()) {
            log.info("[SMS not configured / no phone] would send to {}: {} — {}",
                    message.userPhone(), message.title(), message.body());
            return;
        }
        try {
            ensureInitialized();
            Message.creator(new PhoneNumber(message.userPhone()), new PhoneNumber(fromNumber),
                    message.title() + ": " + message.body()).create();
            log.info("SMS sent to {}", message.userPhone());
        } catch (Exception e) {
            log.warn("SMS to {} failed: {}", message.userPhone(), e.getMessage());
        }
    }

    private void ensureInitialized() {
        if (!initialized) {
            synchronized (this) {
                if (!initialized) {
                    Twilio.init(accountSid, authToken);
                    initialized = true;
                }
            }
        }
    }
}
