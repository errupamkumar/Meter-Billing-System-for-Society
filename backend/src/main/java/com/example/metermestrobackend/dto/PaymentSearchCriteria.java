package com.example.metermestrobackend.dto;

import java.time.LocalDateTime;

/**
 * Optional filters for the admin/staff transaction history ({@code GET /api/payments}).
 * Every field is optional; {@code null} or blank means "no filter".
 *
 * @param userId       resident who paid
 * @param receivedById staff/admin who recorded the payment
 * @param billId       bill the payment settles
 * @param startDate    inclusive lower bound on {@code paymentDate}
 * @param endDate      inclusive upper bound on {@code paymentDate}
 * @param paymentMode  exact payment mode, e.g. "Cash", "Cheque", "Online"
 */
public record PaymentSearchCriteria(
        String userId,
        String receivedById,
        String billId,
        LocalDateTime startDate,
        LocalDateTime endDate,
        String paymentMode) {
}
