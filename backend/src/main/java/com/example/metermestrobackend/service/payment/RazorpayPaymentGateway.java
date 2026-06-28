package com.example.metermestrobackend.service.payment;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Live Razorpay payment gateway. Only registered when {@code razorpay.key-id} is configured (via
 * env), in which case it is {@code @Primary} and takes precedence over {@link ManualPaymentGateway}.
 * Creates orders server-side and verifies the checkout signature before a payment is recorded.
 */
@Component
@Primary
@ConditionalOnProperty(prefix = "razorpay", name = "key-id")
public class RazorpayPaymentGateway implements PaymentGateway {

    @Value("${razorpay.key-id}")
    private String keyId;
    @Value("${razorpay.key-secret}")
    private String keySecret;

    @Override
    public String name() {
        return "razorpay";
    }

    @Override
    public boolean isEnabled() {
        return true;
    }

    @Override
    public String publicKey() {
        return keyId;
    }

    @Override
    public PaymentOrder createOrder(BigDecimal amount, String currency, String receipt) {
        long amountMinor = amount.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValueExact();
        try {
            RazorpayClient client = new RazorpayClient(keyId, keySecret);
            JSONObject request = new JSONObject();
            request.put("amount", amountMinor);
            request.put("currency", currency);
            request.put("receipt", receipt);
            Order order = client.orders.create(request);
            return new PaymentOrder(order.get("id"), keyId, amountMinor, currency);
        } catch (RazorpayException e) {
            throw new IllegalStateException("Failed to create Razorpay order: " + e.getMessage(), e);
        }
    }

    @Override
    public boolean verifyPayment(String orderId, String paymentId, String signature) {
        return RazorpaySignature.verify(orderId, paymentId, signature, keySecret);
    }
}
