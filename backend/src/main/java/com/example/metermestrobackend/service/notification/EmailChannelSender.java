package com.example.metermestrobackend.service.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/**
 * Real email delivery via Spring Mail. Sends through the configured SMTP provider when
 * {@code spring.mail.host} is set; otherwise logs the message (graceful no-op in dev). Wiring a
 * provider (SES/SendGrid/etc.) is purely configuration — no code change.
 */
@Component
public class EmailChannelSender implements ChannelSender {

    private static final Logger log = LoggerFactory.getLogger(EmailChannelSender.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.host:}")
    private String mailHost;
    @Value("${mail.from:no-reply@metermaestro.local}")
    private String from;

    public EmailChannelSender(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    @Override
    public NotificationChannel channel() {
        return NotificationChannel.EMAIL;
    }

    @Override
    public void send(NotificationMessage message) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null || mailHost == null || mailHost.isBlank() || message.userEmail() == null) {
            log.info("[EMAIL not configured] would send to {}: {} — {}", message.userEmail(), message.title(), message.body());
            return;
        }
        try {
            SimpleMailMessage mail = new SimpleMailMessage();
            mail.setFrom(from);
            mail.setTo(message.userEmail());
            mail.setSubject(message.title());
            mail.setText(message.body());
            sender.send(mail);
            log.info("Email sent to {}", message.userEmail());
        } catch (Exception e) {
            log.warn("Email to {} failed: {}", message.userEmail(), e.getMessage());
        }
    }
}
