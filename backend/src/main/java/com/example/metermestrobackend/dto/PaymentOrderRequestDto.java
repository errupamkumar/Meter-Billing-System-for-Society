package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** Request to start an online payment for a bill. */
@Data
public class PaymentOrderRequestDto {

    @NotBlank(message = "billId is required.")
    private String billId;
}
