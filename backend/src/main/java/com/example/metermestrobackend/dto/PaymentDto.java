package com.example.metermestrobackend.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class PaymentDto {
    private String id;
    private String billId;
    private String userId; // Resident who paid
    private String userName; // Denormalized resident name
    private BigDecimal amountPaid;
    private LocalDateTime paymentDate;
    private String paymentMode;
    private String transactionId;
    private String notes;
    private String receivedByUserId; // Staff who recorded
    private String receivedByUserName; // Denormalized staff name
    private LocalDateTime createdAt;
}
