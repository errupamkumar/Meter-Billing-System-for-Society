package com.example.metermestrobackend.service.payment;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/**
 * Default {@link PaymentGateway} used when no online provider is configured: payments are recorded
 * manually (cash/cheque/bank transfer) by staff. Razorpay, when configured, is {@code @Primary} and
 * takes precedence over this bean.
 */
@Component
public class ManualPaymentGateway implements PaymentGateway {

    @Override
    public String name() {
        return "manual";
    }

    @Override
    public boolean isEnabled() {
        return false; // online collection not available
    }

    @Override
    public String publicKey() {
        return null;
    }

    @Override
    public PaymentOrder createOrder(BigDecimal amount, String currency, String receipt) {
        throw new UnsupportedOperationException("Online payments are not enabled; record this payment manually.");
    }

    @Override
    public boolean verifyPayment(String orderId, String paymentId, String signature) {
        return false;
    }
}
