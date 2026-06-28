package com.example.metermestrobackend.service.payment;

import java.math.BigDecimal;

/**
 * Abstraction over an online payment provider. Phase 1 defined the seam; Phase 2 plugs in a real
 * Razorpay implementation behind it. Exactly one {@code PaymentGateway} bean is active:
 * {@code RazorpayPaymentGateway} when configured (it is {@code @Primary}), otherwise
 * {@link ManualPaymentGateway} (offline recording, {@code isEnabled() == false}).
 */
public interface PaymentGateway {

    /** Provider name, e.g. "manual", "razorpay". */
    String name();

    /** Whether online collection is available. When false the UI falls back to manual/offline recording. */
    boolean isEnabled();

    /** The provider's public/publishable key the browser checkout needs (null when disabled). */
    String publicKey();

    /**
     * Create a provider order for the given amount (major units, e.g. rupees) and return a handle
     * the browser checkout uses. {@code receipt} is our own reference (e.g. the bill id).
     */
    PaymentOrder createOrder(BigDecimal amount, String currency, String receipt);

    /** Verify a completed payment's signature before recording it. */
    boolean verifyPayment(String orderId, String paymentId, String signature);

    /** Handle returned when starting a payment; {@code amountMinor} is in the smallest unit (paise). */
    record PaymentOrder(String orderId, String keyId, long amountMinor, String currency) {
    }
}
