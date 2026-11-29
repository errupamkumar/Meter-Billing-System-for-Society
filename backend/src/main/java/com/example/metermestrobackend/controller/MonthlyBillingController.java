
package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.MonthlyBillGenerationRequestDto;
import com.example.metermestrobackend.dto.MonthlyBillGenerationResponseDto;
import com.example.metermestrobackend.service.MonthlyBillingService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/monthly-billing")
@PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('BILL_GENERATE')")
public class MonthlyBillingController {

    private static final Logger log = LoggerFactory.getLogger(MonthlyBillingController.class);

    @Autowired
    private MonthlyBillingService monthlyBillingService;

    @PostMapping("/generate-for-complex")
    public ResponseEntity<MonthlyBillGenerationResponseDto> generateMonthlyBillsForComplex(
            @Valid @RequestBody MonthlyBillGenerationRequestDto request) {
        log.info("POST /api/monthly-billing/generate-for-complex called for Complex ID: {}, Period: {}/{}",
                request.getComplexId(), request.getBillMonth(), request.getBillYear());
        try {
            MonthlyBillGenerationResponseDto response = monthlyBillingService.generateBillsForComplex(request);
            log.info("Monthly bill generation process completed for Complex ID: {}. Message: {}", request.getComplexId(), response.getMessage());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Error during monthly bill generation for Complex ID {}: {}", request.getComplexId(), e.getMessage(), e);
            // Return a more specific error response DTO if available
            return ResponseEntity.internalServerError().body(new MonthlyBillGenerationResponseDto(0,0,0, null,"Failed to generate bills: " + e.getMessage()));
        }
    }
}
