package com.example.metermestrobackend.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import com.example.metermestrobackend.dto.BillDto;
import com.example.metermestrobackend.dto.UnitBillingStatusDto; // Import DTO
import com.example.metermestrobackend.mapper.BillMapper;
import com.example.metermestrobackend.model.Bill;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.service.BillingService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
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
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('BILL_GENERATE')")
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
    @PreAuthorize("@access.canViewUnit(#unitId)")
    public ResponseEntity<List<BillDto>> getBillsForUnit(@PathVariable String unitId) {
        log.info("GET /api/billing/unit/{} called", unitId);
        List<Bill> bills = billingService.getBillsForUnit(unitId);
        return ResponseEntity.ok(billMapper.toDto(bills));
    }

    @GetMapping("/{billId}")
    @PreAuthorize("@access.canViewBill(#billId)")
    public ResponseEntity<BillDto> getBillById(@PathVariable String billId) {
        log.info("GET /api/billing/{} called", billId);
        Optional<Bill> bill = billingService.getBillById(billId);
        return bill.map(b -> ResponseEntity.ok(billMapper.toDto(b)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/my-bills")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<BillDto>> getMyBills(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            log.warn("Unauthenticated attempt to access /my-bills");
            return ResponseEntity.status(401).build();
        }
        User currentUser = (User) authentication.getPrincipal();
        String userEmail = currentUser.getEmail();
        log.info("GET /api/billing/my-bills called for user: {}", userEmail);
        try {
            List<Bill> bills = billingService.getBillsForUser(userEmail);
            log.info("Found {} bills for user {}", bills.size(), userEmail);
            return ResponseEntity.ok(billMapper.toDto(bills));
        } catch (Exception e) {
            log.error("Error fetching bills for user {}: {}", userEmail, e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/eligible-units")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('FINANCE_VIEW')")
    public ResponseEntity<List<UnitBillingStatusDto>> getEligibleUnits(
            @RequestParam(required = false) String complexId,
            @RequestParam(required = false) String buildingId,
            @RequestParam(required = false) String unitId,
            @RequestParam @Min(2000) @Max(2100) int year,
            @RequestParam @Min(1) @Max(12) int month
    ) {
        log.info("GET /api/billing/eligible-units called with complexId: {}, buildingId: {}, unitId: {}, year: {}, month: {}",
                complexId, buildingId, unitId, year, month);
        try {
            List<UnitBillingStatusDto> eligibleUnits = billingService.getEligibleUnitsForBilling(complexId, buildingId, unitId, year, month);
            log.info("Found {} eligible units for billing period {}/{}.", eligibleUnits.size(), month, year);
            return ResponseEntity.ok(eligibleUnits);
        } catch (Exception e) {
            log.error("Error fetching eligible units: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().build(); // Or a more specific error DTO
        }
    }

    // Add endpoints for getting Bill PDF, marking as paid, etc.
}


