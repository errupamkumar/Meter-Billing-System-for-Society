package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.security.SecurityUtils;
import com.example.metermestrobackend.service.notification.ChannelPreferenceService;
import com.example.metermestrobackend.service.notification.NotificationChannel;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** The current user's notification channel preferences (which channels they receive). */
@RestController
@RequestMapping("/api/notifications/preferences")
public class NotificationPreferenceController {

    private final ChannelPreferenceService preferenceService;

    public NotificationPreferenceController(ChannelPreferenceService preferenceService) {
        this.preferenceService = preferenceService;
    }

    @GetMapping
    public ResponseEntity<Map<NotificationChannel, Boolean>> getPreferences() {
        return ResponseEntity.ok(preferenceService.getPreferences(SecurityUtils.getCurrentUserId()));
    }

    @PutMapping("/{channel}")
    public ResponseEntity<Map<NotificationChannel, Boolean>> setPreference(
            @PathVariable NotificationChannel channel, @RequestParam boolean enabled) {
        String userId = SecurityUtils.getCurrentUserId();
        preferenceService.setPreference(userId, channel, enabled);
        return ResponseEntity.ok(preferenceService.getPreferences(userId));
    }
}
