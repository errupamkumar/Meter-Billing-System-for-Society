package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.PaymentOrderRequestDto;
import com.example.metermestrobackend.dto.PaymentVerifyRequestDto;
import com.example.metermestrobackend.security.SecurityUtils;
import com.example.metermestrobackend.service.PaymentCheckoutService;
import com.example.metermestrobackend.service.payment.RazorpaySignature;
import jakarta.validation.Valid;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Online payment checkout for residents: start an order, verify the browser result, and accept
 * Razorpay server-to-server webhooks. The webhook ({@code /webhook}) is the authoritative
 * confirmation — it records the payment even if the browser closed before the callback ran.
 * Tenant-scoped for resident calls; the webhook authenticates via its signature.
 */
@RestController
@RequestMapping("/api/payments")
public class PaymentCheckoutController {

    private static final Logger log = LoggerFactory.getLogger(PaymentCheckoutController.class);

    private final PaymentCheckoutService checkoutService;

    @Value("${razorpay.webhook-secret:}")
    private String webhookSecret;

    public PaymentCheckoutController(PaymentCheckoutService checkoutService) {
        this.checkoutService = checkoutService;
    }

    @PostMapping("/order")
    @org.springframework.security.access.prepost.PreAuthorize("@access.canViewBill(#request.billId)")
    public ResponseEntity<Map<String, Object>> createOrder(@Valid @RequestBody PaymentOrderRequestDto request) {
        return ResponseEntity.ok(checkoutService.createOrder(request.getBillId()));
    }

    @PostMapping("/verify")
    @org.springframework.security.access.prepost.PreAuthorize("@access.canViewBill(#request.billId)")
    public ResponseEntity<Map<String, Object>> verify(@Valid @RequestBody PaymentVerifyRequestDto request) {
        checkoutService.verifyAndRecord(request, SecurityUtils.getCurrentUser().getEmail());
        return ResponseEntity.ok(Map.of("success", true));
    }

    /**
     * Razorpay webhook. Public, but authenticated by the {@code X-Razorpay-Signature} HMAC over the
     * raw body. On {@code order.paid} it idempotently records the payment for the bill (the order's
     * receipt). Always returns 200 for handled/ignored events so Razorpay does not retry; 400 only
     * when the signature is invalid.
     */
    @PostMapping("/webhook")
    public ResponseEntity<String> webhook(@RequestBody String rawBody,
                                          @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        if (webhookSecret == null || webhookSecret.isBlank()) {
            log.warn("Razorpay webhook received but no webhook secret configured; ignoring.");
            return ResponseEntity.ok("ignored");
        }
        if (!RazorpaySignature.verifyWebhook(rawBody, signature, webhookSecret)) {
            log.warn("Razorpay webhook signature verification failed.");
            return ResponseEntity.badRequest().body("invalid signature");
        }
        try {
            JSONObject payload = new JSONObject(rawBody);
            String event = payload.optString("event");
            if ("order.paid".equals(event)) {
                JSONObject entities = payload.getJSONObject("payload");
                JSONObject order = entities.getJSONObject("order").getJSONObject("entity");
                JSONObject payment = entities.getJSONObject("payment").getJSONObject("entity");
                checkoutService.handleWebhookPayment(
                        order.optString("id", null),
                        payment.optString("id", null),
                        order.optString("receipt", null)); // receipt == our bill id
            } else {
                log.info("Ignoring Razorpay webhook event: {}", event);
            }
        } catch (Exception e) {
            // Don't fail the webhook on a parse/record error after a valid signature — log and 200.
            log.error("Error handling Razorpay webhook: {}", e.getMessage(), e);
        }
        return ResponseEntity.ok("ok");
    }
}
