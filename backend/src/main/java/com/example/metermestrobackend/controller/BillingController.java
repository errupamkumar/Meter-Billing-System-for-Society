package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.BillDto;
import com.example.metermestrobackend.mapper.BillMapper;
import com.example.metermestrobackend.model.Bill;
import com.example.metermestrobackend.service.BillingService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/billing")
@Validated // Enable validation for request parameters
public class BillingController {

    private static final Logger log = LoggerFactory.getLogger(BillingController.class);

    @Autowired
    private BillingService billingService;

    @Autowired
    private BillMapper billMapper;

    @PostMapping("/generate")
    public ResponseEntity<BillDto> generateBill(
            @RequestParam String unitId,
            @RequestParam @Min(2000) @Max(2100) int year,
            @RequestParam @Min(1) @Max(12) int month) {
        log.info("POST /api/billing/generate called for Unit ID: {}, Period: {}/{}", unitId, month, year);
        try {
            Bill generatedBill = billingService.generateBillForUnit(unitId, year, month);
            log.info("Bill generated successfully for Unit ID: {}, Bill ID: {}", unitId, generatedBill.getId());
            return ResponseEntity.ok(billMapper.toDto(generatedBill));
        } catch (Exception e) {
             log.error("Error generating bill for Unit ID: {}, Period: {}/{}. Error: {}", unitId, month, year, e.getMessage(), e);
             // Consider returning a more specific error response based on the exception type
             return ResponseEntity.internalServerError().body(null); // Avoid sending sensitive error details
        }
    }

    @GetMapping("/unit/{unitId}")
    public ResponseEntity<List<BillDto>> getBillsForUnit(@PathVariable String unitId) {
         log.info("GET /api/billing/unit/{} called", unitId);
        List<Bill> bills = billingService.getBillsForUnit(unitId);
        return ResponseEntity.ok(billMapper.toDto(bills));
    }

    @GetMapping("/{billId}")
    public ResponseEntity<BillDto> getBillById(@PathVariable String billId) {
        log.info("GET /api/billing/{} called", billId);
        Optional<Bill> bill = billingService.getBillById(billId);
        return bill.map(b -> ResponseEntity.ok(billMapper.toDto(b)))
                   .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Add endpoints for getting Bill PDF, marking as paid, etc.
}
