package com.example.metermestrobackend.security;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.*;

/** Password-guessing protection: limits per account and per client, window expiry, reset on success. */
class LoginThrottleTest {

    /** A clock the test can move forward. */
    private static final class TestClock extends Clock {
        Instant now = Instant.parse("2026-11-28T10:00:00Z");

        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }

    private final TestClock clock = new TestClock();
    private final LoginThrottle throttle = new LoginThrottle(3, 5, Duration.ofMinutes(15), clock);

    @Test
    void blocksAnAccountAfterTooManyWrongPasswords() {
        for (int i = 0; i < 3; i++) {
            assertEquals(0, throttle.retryAfterSeconds("a@x.com", "1.1.1.1"));
            throttle.recordFailure("a@x.com", "1.1.1.1");
        }
        long wait = throttle.retryAfterSeconds("A@X.com ", "2.2.2.2"); // case and spaces ignored, any client
        assertTrue(wait > 0 && wait <= 900, "blocked for the rest of the window: " + wait);
        assertEquals(0, throttle.retryAfterSeconds("b@x.com", "2.2.2.2"), "other accounts are unaffected");
    }

    @Test
    void theBlockEndsWhenTheWindowPasses() {
        for (int i = 0; i < 3; i++) throttle.recordFailure("a@x.com", "1.1.1.1");
        clock.now = clock.now.plus(Duration.ofMinutes(16));
        assertEquals(0, throttle.retryAfterSeconds("a@x.com", "1.1.1.1"));
    }

    @Test
    void aSuccessfulSignInClearsTheAccountCount() {
        throttle.recordFailure("a@x.com", "1.1.1.1");
        throttle.recordFailure("a@x.com", "1.1.1.1");
        throttle.recordSuccess("a@x.com");
        throttle.recordFailure("a@x.com", "1.1.1.1");
        assertEquals(0, throttle.retryAfterSeconds("a@x.com", "9.9.9.9"));
    }

    @Test
    void blocksAClientTryingManyAccounts() {
        for (int i = 0; i < 5; i++) throttle.recordFailure("user" + i + "@x.com", "6.6.6.6");
        assertTrue(throttle.retryAfterSeconds("new@x.com", "6.6.6.6") > 0);
        assertEquals(0, throttle.retryAfterSeconds("new@x.com", "7.7.7.7"));
    }
}
