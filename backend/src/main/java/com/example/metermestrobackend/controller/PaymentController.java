package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.PaymentDto;
import com.example.metermestrobackend.dto.PaymentSearchCriteria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDateTime;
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

    /**
     * Transaction history for the admin portal: paginated, newest first by default, all filters optional.
     * Example: {@code GET /api/payments?paymentMode=Cash&startDate=2026-01-01T00:00:00&page=0&size=10}
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<Page<PaymentDto>> searchPayments(
            @RequestParam(required = false) String userId,
            @RequestParam(required = false) String receivedById,
            @RequestParam(required = false) String billId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(required = false) String paymentMode,
            @PageableDefault(size = 10, sort = "paymentDate", direction = Sort.Direction.DESC) Pageable pageable) {
        PaymentSearchCriteria criteria = new PaymentSearchCriteria(userId, receivedById, billId, startDate, endDate, paymentMode);
        log.info("GET /api/payments called with {} {}", criteria, pageable);
        return ResponseEntity.ok(paymentService.searchPayments(criteria, pageable));
    }
}
