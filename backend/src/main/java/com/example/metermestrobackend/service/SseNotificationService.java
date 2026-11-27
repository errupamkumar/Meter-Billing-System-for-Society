package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.NotificationDto;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class SseNotificationService {

    private static final Logger log = LoggerFactory.getLogger(SseNotificationService.class);
    // Stores SseEmitters per user ID. A user might have multiple tabs/devices.
    private final Map<String, List<SseEmitter>> emitters = new ConcurrentHashMap<>();
    // Jackson 3: java.time support is built in and dates serialize as ISO-8601 strings by default.
    private final JsonMapper objectMapper = JsonMapper.builder().build();

    // Use a dedicated thread pool for sending SSE messages to avoid blocking
    private final ExecutorService sseSenderExecutor = Executors.newCachedThreadPool();


    public void addEmitter(String userId, SseEmitter emitter) {
        emitters.computeIfAbsent(userId, k -> new CopyOnWriteArrayList<>()).add(emitter);
        log.info("SSE Emitter added for user {}. Total emitters for user: {}", userId, emitters.get(userId).size());

        emitter.onCompletion(() -> removeEmitter(userId, emitter));
        emitter.onTimeout(() -> removeEmitter(userId, emitter));
        emitter.onError(e -> {
            log.warn("Error on SSE emitter for user {}: {}. Removing emitter.", userId, e.getMessage());
            removeEmitter(userId, emitter);
        });
    }

    public void removeEmitter(String userId, SseEmitter emitter) {
        List<SseEmitter> userEmitters = emitters.get(userId);
        if (userEmitters != null) {
            userEmitters.remove(emitter);
            if (userEmitters.isEmpty()) {
                emitters.remove(userId);
            }
            log.info("SSE Emitter removed for user {}. Remaining for user: {}. Total users with emitters: {}",
                    userId, userEmitters != null ? userEmitters.size() : 0, emitters.size());
        }
    }

    public void sendNotificationToUser(String userId, NotificationDto notification) {
        List<SseEmitter> userEmitters = emitters.get(userId);
        if (userEmitters != null && !userEmitters.isEmpty()) {
            log.info("Sending notification ID {} to user {} ({} active emitters)", notification.getId(), userId, userEmitters.size());
            String notificationJson;
            try {
                notificationJson = objectMapper.writeValueAsString(notification);
            } catch (JacksonException e) {
                log.error("Failed to serialize notification {} to JSON for user {}", notification.getId(), userId, e);
                return;
            }

            // Iterate over a copy in case of concurrent modification
            List<SseEmitter> emittersToSend = new CopyOnWriteArrayList<>(userEmitters);

            for (SseEmitter emitter : emittersToSend) {
                sseSenderExecutor.execute(() -> { // Send asynchronously
                    try {
                        emitter.send(SseEmitter.event().name("new_notification").data(notificationJson).id(notification.getId()));
                        log.debug("Sent notification {} to an emitter for user {}", notification.getId(), userId);
                    } catch (IOException e) {
                        log.warn("Failed to send notification {} to user {} via SSE: {}. Removing emitter.", notification.getId(), userId, e.getMessage());
                        // This emitter is likely broken, remove it
                        removeEmitter(userId, emitter); // This will also complete the emitter
                        // emitter.completeWithError(e); // This might be redundant if removeEmitter calls onCompletion/onError
                    } catch (Exception e) {
                        log.error("Unexpected error sending notification {} to user {}: {}", notification.getId(), userId, e.getMessage(), e);
                        removeEmitter(userId, emitter);
                    }
                });
            }
        } else {
            log.debug("No active SSE emitters found for user {} to send notification {}", userId, notification.getId());
        }
    }

    public void sendGlobalHeartbeat() {
        log.trace("Attempting to send heartbeat to all active SSE emitters.");
        int totalEmitters = 0;
        for (Map.Entry<String, List<SseEmitter>> entry : emitters.entrySet()) {
            String userId = entry.getKey();
            List<SseEmitter> userEmitters = new CopyOnWriteArrayList<>(entry.getValue()); // Iterate over a copy
            totalEmitters += userEmitters.size();

            for (SseEmitter emitter : userEmitters) {
                sseSenderExecutor.execute(() -> {
                    try {
                        emitter.send(SseEmitter.event().name("heartbeat").comment("ping").id(String.valueOf(System.currentTimeMillis())));
                        log.trace("Sent heartbeat to an emitter for user {}", userId);
                    } catch (IOException e) {
                        log.warn("Failed to send heartbeat to user {} via SSE: {}. Removing emitter.", userId, e.getMessage());
                        removeEmitter(userId, emitter);
                    } catch (Exception e) {
                        log.error("Unexpected error sending heartbeat to user {}: {}", userId, e.getMessage(), e);
                        removeEmitter(userId, emitter);
                    }
                });
            }
        }
        if (totalEmitters > 0) {
            log.debug("Sent heartbeat to {} active SSE emitters.", totalEmitters);
        }
    }
}