package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.CreateNotificationRequestDto;
import com.example.metermestrobackend.dto.NotificationDto;
import com.example.metermestrobackend.model.Notification;
import com.example.metermestrobackend.service.NotificationService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private static final Logger log = LoggerFactory.getLogger(NotificationController.class);

    @Autowired
    private NotificationService notificationService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('PAYMENT_RECORD')")
    public ResponseEntity<NotificationDto> sendNotification(
            @Valid @RequestBody CreateNotificationRequestDto request,
            Authentication authentication) {
        String senderEmail = authentication.getName();
        log.info("POST /api/notifications called by {}", senderEmail);
        Notification sentNotification = notificationService.sendNotification(request, senderEmail);
        // For simplicity, returning a basic DTO or just the ID.
        // A full NotificationDto might be complex here if it needs individual read status for sender.
        // Let's assume the mapper can handle a basic conversion or we return a simplified response.
        NotificationDto responseDto = new NotificationDto(); // Placeholder
        responseDto.setId(sentNotification.getId());
        responseDto.setTitle(sentNotification.getTitle());
        responseDto.setMessage(sentNotification.getMessage());
        responseDto.setSenderName(sentNotification.getSender().getName());
        responseDto.setCreatedAt(sentNotification.getCreatedAt());
        responseDto.setTargetType(sentNotification.getTargetType());
        responseDto.setTargetId(sentNotification.getTargetId());


        log.info("Notification sent successfully with ID: {}", sentNotification.getId());
        return new ResponseEntity<>(responseDto, HttpStatus.CREATED);
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<NotificationDto>> getMyNotifications(Authentication authentication, Pageable pageable) {
        String userEmail = authentication.getName();
        log.info("GET /api/notifications called for user {}", userEmail);
        Page<NotificationDto> notifications = notificationService.getNotificationsForUser(userEmail, pageable);
        return ResponseEntity.ok(notifications);
    }

    @PutMapping("/{notificationId}/read")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> markNotificationAsRead(
            @PathVariable String notificationId,
            Authentication authentication) {
        String userEmail = authentication.getName();
        log.info("PUT /api/notifications/{}/read called by user {}", notificationId, userEmail);
        boolean success = notificationService.markNotificationAsRead(notificationId, userEmail);
        if (success) {
            return ResponseEntity.ok().build();
        } else {
            // Could be 404 if notification not found or not applicable to user,
            // or 304 Not Modified if already read. For simplicity, return ok.
            return ResponseEntity.status(HttpStatus.NOT_MODIFIED).build();
        }
    }

    @PutMapping("/read-all")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> markAllNotificationsAsRead(Authentication authentication) {
        String userEmail = authentication.getName();
        log.info("PUT /api/notifications/read-all called by user {}", userEmail);
        notificationService.markAllNotificationsAsRead(userEmail);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/unread-count")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Long> getUnreadNotificationCount(Authentication authentication) {
        String userEmail = authentication.getName();
        log.debug("GET /api/notifications/unread-count called for user {}", userEmail);
        long count = notificationService.getUnreadNotificationCount(userEmail);
        return ResponseEntity.ok(count);
    }

}
