package com.example.metermestrobackend.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Slows down password guessing. Wrong passwords are counted per e-mail address and per client
 * address inside a rolling window; once a limit is reached, further sign-ins for that key are refused
 * (HTTP 429) until the window has passed. A successful sign-in clears the count for the e-mail.
 *
 * <p>In-memory on purpose: it needs no extra infrastructure, and a restart only resets counters.
 * Limits are set with {@code app.security.login.*} properties.</p>
 */
@Component
public class LoginThrottle {

    private final int maxPerAccount;
    private final int maxPerClient;
    private final Duration window;
    private final Clock clock;
    private final Map<String, Attempts> attempts = new ConcurrentHashMap<>();

    @org.springframework.beans.factory.annotation.Autowired
    public LoginThrottle(@Value("${app.security.login.max-failures-per-account:5}") int maxPerAccount,
                         @Value("${app.security.login.max-failures-per-client:20}") int maxPerClient,
                         @Value("${app.security.login.lockout-minutes:15}") long lockoutMinutes) {
        this(maxPerAccount, maxPerClient, Duration.ofMinutes(lockoutMinutes), Clock.systemUTC());
    }

    LoginThrottle(int maxPerAccount, int maxPerClient, Duration window, Clock clock) {
        this.maxPerAccount = maxPerAccount;
        this.maxPerClient = maxPerClient;
        this.window = window;
        this.clock = clock;
    }

    /** Seconds the caller must wait before trying again, or 0 when a sign-in may be attempted. */
    public long retryAfterSeconds(String email, String client) {
        return Math.max(blockedFor(accountKey(email), maxPerAccount), blockedFor(clientKey(client), maxPerClient));
    }

    public void recordFailure(String email, String client) {
        bump(accountKey(email));
        bump(clientKey(client));
    }

    public void recordSuccess(String email) {
        attempts.remove(accountKey(email));
    }

    private long blockedFor(String key, int limit) {
        Attempts a = attempts.get(key);
        if (a == null) return 0;
        Instant now = clock.instant();
        if (now.isAfter(a.windowStart.plus(window))) {
            attempts.remove(key, a);
            return 0;
        }
        if (a.count < limit) return 0;
        return Math.max(1, Duration.between(now, a.windowStart.plus(window)).toSeconds());
    }

    private void bump(String key) {
        Instant now = clock.instant();
        attempts.compute(key, (k, a) -> {
            if (a == null || now.isAfter(a.windowStart.plus(window))) return new Attempts(now, 1);
            return new Attempts(a.windowStart, a.count + 1);
        });
        if (attempts.size() > 10_000) {
            attempts.entrySet().removeIf(e -> now.isAfter(e.getValue().windowStart.plus(window)));
        }
    }

    private static String accountKey(String email) {
        return "a:" + (email == null ? "" : email.trim().toLowerCase(Locale.ROOT));
    }

    private static String clientKey(String client) {
        return "c:" + (client == null ? "" : client);
    }

    private record Attempts(Instant windowStart, int count) {
    }
}
