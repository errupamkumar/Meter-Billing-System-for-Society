package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.PaymentDto;
import com.example.metermestrobackend.dto.RecordPaymentRequestDto;
import com.example.metermestrobackend.mapper.PaymentMapper;
import com.example.metermestrobackend.model.Payment;
import com.example.metermestrobackend.service.PaymentService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private static final Logger log = LoggerFactory.getLogger(PaymentController.class);

    @Autowired
    private PaymentService paymentService;
    @Autowired
    private PaymentMapper paymentMapper;

    @PostMapping("/record")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')") // Only Admin or Staff can record payments
    public ResponseEntity<PaymentDto> recordPayment(
            @Valid @RequestBody RecordPaymentRequestDto request,
            Authentication authentication) {

        String receivedByEmail = authentication.getName(); // Get email of logged-in staff/admin
        log.info("POST /api/payments/record called by user: {}", receivedByEmail);
        log.debug("Request body: {}", request);

        Payment savedPayment = paymentService.recordPayment(request, receivedByEmail);
        return new ResponseEntity<>(paymentMapper.toDto(savedPayment), HttpStatus.CREATED);
    }

    @GetMapping("/bill/{billId}")
    @PreAuthorize("isAuthenticated()") // Any authenticated user can potentially see payments for a bill? Or limit?
    public ResponseEntity<List<PaymentDto>> getPaymentsForBill(@PathVariable String billId) {
        log.info("GET /api/payments/bill/{} called", billId);
        List<PaymentDto> payments = paymentService.getPaymentsForBill(billId);
        return ResponseEntity.ok(payments);
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN') or #userId == authentication.principal.id") // Admin or the user themselves
    public ResponseEntity<List<PaymentDto>> getPaymentsForUser(@PathVariable String userId) {
         log.info("GET /api/payments/user/{} called", userId);
         List<PaymentDto> payments = paymentService.getPaymentsByUser(userId);
         return ResponseEntity.ok(payments);
    }

     // Endpoint for residents to get their own payments
    @GetMapping("/my-payments")
    @PreAuthorize("hasRole('RESIDENT')")
    public ResponseEntity<List<PaymentDto>> getMyPayments(Authentication authentication) {
         com.example.metermestrobackend.model.User currentUser = (com.example.metermestrobackend.model.User) authentication.getPrincipal();
         String userId = currentUser.getId();
         log.info("GET /api/payments/my-payments called for user ID: {}", userId);
         List<PaymentDto> payments = paymentService.getPaymentsByUser(userId);
         return ResponseEntity.ok(payments);
    }

    // Add other endpoints as needed (e.g., get payment by ID, search)
}
