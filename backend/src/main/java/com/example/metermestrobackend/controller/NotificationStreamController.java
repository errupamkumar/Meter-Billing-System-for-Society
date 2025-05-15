package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.service.SseNotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter; // Ensure this import is correct

import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@RestController
@RequestMapping("/api/notifications")
public class NotificationStreamController {

    private static final Logger log = LoggerFactory.getLogger(NotificationStreamController.class);
    private final SseNotificationService sseNotificationService;
    // Use a dedicated thread pool for SSE tasks to avoid blocking web server threads
    private final ExecutorService sseExecutor = Executors.newCachedThreadPool();


    @Autowired
    public NotificationStreamController(SseNotificationService sseNotificationService) {
        this.sseNotificationService = sseNotificationService;
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamNotifications(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            log.warn("Unauthenticated attempt to connect to SSE stream.");
            // For unauthenticated, immediately complete the emitter or throw an exception
            // Depending on how Spring Security handles this for TEXT_EVENT_STREAM
            SseEmitter emitter = new SseEmitter(-1L); // Use a very long timeout or -1 for indefinite
            try {
                emitter.send(SseEmitter.event().name("error").data("Unauthorized").build());
                emitter.completeWithError(new SecurityException("Unauthorized SSE connection attempt."));
            } catch (IOException e) {
                log.error("Error sending unauthorized message on SSE emitter", e);
            }
            return emitter; // Return an emitter that will quickly close or error out
        }

        String userId = authentication.getName(); // Assuming email is the username and principal name
        log.info("User {} attempting to subscribe to SSE notification stream.", userId);

        SseEmitter emitter = new SseEmitter(30 * 60 * 1000L); // 30 minutes timeout for the emitter

        // Register the emitter
        sseNotificationService.addEmitter(userId, emitter);

        // Initial event to confirm connection
        sseExecutor.execute(() -> {
            try {
                emitter.send(SseEmitter.event().name("connection").data("SSE Connection established for user: " + userId).id(String.valueOf(System.currentTimeMillis())));
                log.info("SSE Connection established and confirmation sent to user {}", userId);
            } catch (IOException e) {
                log.warn("Failed to send initial connection event to user {}: {}", userId, e.getMessage());
                // Emitter might already be dead, remove it
                sseNotificationService.removeEmitter(userId, emitter);
                emitter.completeWithError(e);
            }
        });

        emitter.onCompletion(() -> {
            log.info("SSE Emitter completed for user {}", userId);
            sseNotificationService.removeEmitter(userId, emitter);
        });
        emitter.onTimeout(() -> {
            log.info("SSE Emitter timed out for user {}", userId);
            sseNotificationService.removeEmitter(userId, emitter);
            emitter.complete(); // Ensure emitter is completed on timeout
        });
        emitter.onError(throwable -> {
            log.error("SSE Emitter error for user {}: {}", userId, throwable.getMessage());
            sseNotificationService.removeEmitter(userId, emitter);
            // Do not call emitter.completeWithError(throwable) here again if already called
        });


        // Send a heartbeat every 20 seconds to keep the connection alive
        // This is important for proxies and load balancers that might close idle connections
        // For simplicity, this is not added here, but should be considered for production.

        log.info("SSE emitter created and returned for user {}.", userId);
        return emitter;
    }
}
