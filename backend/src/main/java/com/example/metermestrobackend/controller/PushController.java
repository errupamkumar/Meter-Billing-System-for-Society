package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.PushSubscribeRequest;
import com.example.metermestrobackend.model.PushSubscription;
import com.example.metermestrobackend.repository.PushSubscriptionRepository;
import com.example.metermestrobackend.security.SecurityUtils;
import com.example.metermestrobackend.service.notification.WebPushService;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Web Push subscription API. The frontend fetches the VAPID public key, subscribes the browser,
 * and registers the subscription here so the backend can push to it. Tenant-scoped via the
 * subscription's society_id (auto-stamped).
 */
@RestController
@RequestMapping("/api/push")
public class PushController {

    private final PushSubscriptionRepository subscriptionRepository;
    private final WebPushService webPushService;

    public PushController(PushSubscriptionRepository subscriptionRepository, WebPushService webPushService) {
        this.subscriptionRepository = subscriptionRepository;
        this.webPushService = webPushService;
    }

    /** The VAPID public key the browser needs to subscribe. */
    @GetMapping("/public-key")
    public ResponseEntity<Map<String, String>> publicKey() {
        return ResponseEntity.ok(Map.of("publicKey", webPushService.getPublicKey()));
    }

    /** Register (or refresh) the current user's browser subscription. */
    @PostMapping("/subscribe")
    @Transactional
    public ResponseEntity<Void> subscribe(@RequestBody PushSubscribeRequest request) {
        if (request.getEndpoint() == null || request.getKeys() == null) {
            return ResponseEntity.badRequest().build();
        }
        PushSubscription sub = subscriptionRepository.findByEndpoint(request.getEndpoint())
                .orElseGet(PushSubscription::new);
        sub.setUserId(SecurityUtils.getCurrentUserId());
        sub.setEndpoint(request.getEndpoint());
        sub.setP256dh(request.getKeys().getP256dh());
        sub.setAuth(request.getKeys().getAuth());
        subscriptionRepository.save(sub);
        return ResponseEntity.ok().build();
    }

    /** Remove a subscription (e.g. when the user disables notifications). */
    @DeleteMapping("/unsubscribe")
    @Transactional
    public ResponseEntity<Void> unsubscribe(@RequestParam String endpoint) {
        subscriptionRepository.findByEndpoint(endpoint).ifPresent(subscriptionRepository::delete);
        return ResponseEntity.noContent().build();
    }
}
