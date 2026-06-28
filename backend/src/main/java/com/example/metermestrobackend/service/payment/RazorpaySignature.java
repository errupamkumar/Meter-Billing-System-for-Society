package com.example.metermestrobackend.service.payment;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

/**
 * Verifies a Razorpay payment signature: HMAC-SHA256 of {@code orderId|paymentId} keyed by the
 * secret, hex-encoded, compared in constant time to the signature returned by checkout.
 */
public final class RazorpaySignature {

    private RazorpaySignature() {
    }

    public static boolean verify(String orderId, String paymentId, String signature, String secret) {
        if (orderId == null || paymentId == null || signature == null || secret == null) {
            return false;
        }
        String expected = hmacSha256Hex(orderId + "|" + paymentId, secret);
        return constantTimeEquals(expected, signature);
    }

    /** Verify a Razorpay webhook: HMAC-SHA256 of the raw request body, keyed by the webhook secret. */
    public static boolean verifyWebhook(String rawBody, String signature, String secret) {
        if (rawBody == null || signature == null || secret == null || secret.isBlank()) {
            return false;
        }
        return constantTimeEquals(hmacSha256Hex(rawBody, secret), signature);
    }

    static String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(raw.length * 2);
            for (byte b : raw) {
                sb.append(Character.forDigit((b >> 4) & 0xF, 16));
                sb.append(Character.forDigit(b & 0xF, 16));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to compute HMAC-SHA256", e);
        }
    }

    private static boolean constantTimeEquals(String a, String b) {
        if (a.length() != b.length()) {
            return false;
        }
        int result = 0;
        for (int i = 0; i < a.length(); i++) {
            result |= a.charAt(i) ^ b.charAt(i);
        }
        return result == 0;
    }
}
