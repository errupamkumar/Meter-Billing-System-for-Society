package com.example.metermestrobackend.service.notification;

import com.example.metermestrobackend.model.PushSubscription;
import com.example.metermestrobackend.repository.PushSubscriptionRepository;
import tools.jackson.databind.json.JsonMapper;
import jakarta.annotation.PostConstruct;
import nl.martijndwars.webpush.Notification;
import nl.martijndwars.webpush.PushService;
import nl.martijndwars.webpush.Subscription;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.Security;
import java.util.List;
import java.util.Map;

/**
 * Sends encrypted Web Push (VAPID) messages to a user's subscribed browsers. Wraps the web-push
 * library, registers BouncyCastle once, and prunes subscriptions the push service reports as gone
 * (404/410). The public VAPID key is exposed to the frontend by {@code PushController}.
 */
@Service
public class WebPushService {

    private static final Logger log = LoggerFactory.getLogger(WebPushService.class);

    private final PushSubscriptionRepository subscriptionRepository;
    private final JsonMapper objectMapper = JsonMapper.builder().build();

    @Value("${vapid.public.key}")
    private String publicKey;
    @Value("${vapid.private.key}")
    private String privateKey;
    @Value("${vapid.subject}")
    private String subject;

    private PushService pushService;

    public WebPushService(PushSubscriptionRepository subscriptionRepository) {
        this.subscriptionRepository = subscriptionRepository;
    }

    public String getPublicKey() {
        return publicKey;
    }

    @PostConstruct
    void init() {
        if (Security.getProvider(BouncyCastleProvider.PROVIDER_NAME) == null) {
            Security.addProvider(new BouncyCastleProvider());
        }
        try {
            pushService = new PushService(publicKey, privateKey, subject);
        } catch (Exception e) {
            log.error("Failed to initialize Web Push service: {}", e.getMessage());
        }
    }

    /** Deliver a push to every browser the user has subscribed. Best-effort; never throws. */
    public void sendToUser(String userId, String title, String body) {
        if (pushService == null) {
            return;
        }
        List<PushSubscription> subscriptions = subscriptionRepository.findByUserId(userId);
        if (subscriptions.isEmpty()) {
            return;
        }
        String payload;
        try {
            payload = objectMapper.writeValueAsString(Map.of("title", title, "body", body));
        } catch (Exception e) {
            log.warn("Could not serialize push payload: {}", e.getMessage());
            return;
        }
        for (PushSubscription sub : subscriptions) {
            try {
                Subscription subscription = new Subscription(
                        sub.getEndpoint(), new Subscription.Keys(sub.getP256dh(), sub.getAuth()));
                var response = pushService.send(new Notification(subscription, payload));
                int status = response.getStatusLine().getStatusCode();
                if (status == 404 || status == 410) {
                    subscriptionRepository.delete(sub); // subscription expired/unsubscribed
                    log.info("Pruned expired push subscription for user {}", userId);
                }
            } catch (Exception e) {
                log.warn("Web push to user {} failed: {}", userId, e.getMessage());
            }
        }
    }
}
