package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** The values Razorpay checkout returns on success, plus the bill being paid. */
@Data
public class PaymentVerifyRequestDto {

    @NotBlank(message = "billId is required.")
    private String billId;

    @NotBlank
    private String razorpayOrderId;

    @NotBlank
    private String razorpayPaymentId;

    @NotBlank
    private String razorpaySignature;
}
