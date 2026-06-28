package com.example.metermestrobackend.service.payment;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RazorpaySignatureTest {

    @Test
    void hmacMatchesKnownVector() {
        // Canonical HMAC-SHA256 test vector (key="key", data="The quick brown fox jumps over the lazy dog").
        assertEquals(
                "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
                RazorpaySignature.hmacSha256Hex("The quick brown fox jumps over the lazy dog", "key"));
    }

    @Test
    void verifiesACorrectlySignedPayment() {
        String secret = "test_secret", orderId = "order_ABC123", paymentId = "pay_XYZ789";
        String signature = RazorpaySignature.hmacSha256Hex(orderId + "|" + paymentId, secret);
        assertTrue(RazorpaySignature.verify(orderId, paymentId, signature, secret));
    }

    @Test
    void rejectsWrongSignature() {
        assertFalse(RazorpaySignature.verify("order_ABC123", "pay_XYZ789", "deadbeef", "test_secret"));
    }

    @Test
    void rejectsTamperedPaymentId() {
        String secret = "test_secret";
        String signature = RazorpaySignature.hmacSha256Hex("order_ABC123|pay_XYZ789", secret);
        assertFalse(RazorpaySignature.verify("order_ABC123", "pay_TAMPERED", signature, secret));
    }

    @Test
    void rejectsNulls() {
        assertFalse(RazorpaySignature.verify(null, "p", "s", "secret"));
    }

    @Test
    void verifiesWebhookSignatureOverRawBody() {
        String body = "{\"event\":\"order.paid\"}";
        String secret = "wh_secret";
        String signature = RazorpaySignature.hmacSha256Hex(body, secret);
        assertTrue(RazorpaySignature.verifyWebhook(body, signature, secret));
        assertFalse(RazorpaySignature.verifyWebhook(body, "wrong", secret));
        assertFalse(RazorpaySignature.verifyWebhook(body, signature, ""), "blank secret must be rejected");
    }
}
