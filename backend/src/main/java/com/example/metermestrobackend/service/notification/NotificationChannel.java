package com.example.metermestrobackend.service.notification;

/** Delivery channels a notification can be sent through. */
public enum NotificationChannel {
    IN_APP,   // real-time via SSE (live today)
    EMAIL,    // stub today; wire a provider (SES/SendGrid) later
    SMS,      // stub today; wire a provider (MSG91/Twilio) later
    WHATSAPP, // stub today
    PUSH      // web-push (PWA) — wire VAPID later
}
