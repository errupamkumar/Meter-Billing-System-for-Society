package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class RecordPaymentRequestDto {

    @NotBlank(message = "Bill ID is required.")
    private String billId;

    // userId (resident) could be derived from billId or explicitly passed if needed
    // private String userId;

    @NotNull(message = "Amount paid is required.")
    @Positive(message = "Amount paid must be positive.")
    private BigDecimal amountPaid;

    @NotNull(message = "Payment date is required.")
    @PastOrPresent(message = "Payment date cannot be in the future.")
    private LocalDateTime paymentDate;

    @NotBlank(message = "Payment mode is required.")
    private String paymentMode; // e.g., "Cash", "Cheque", "Online Gateway", "Bank Transfer"

    private String transactionId; // e.g., Cheque number, gateway reference

    private String notes;

    // receivedByUserId will be taken from the authenticated staff/admin user server-side
}
