package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.LedgerEntryDto;
import com.example.metermestrobackend.service.LedgerService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/ledger")
@Validated // For validating request parameters
public class LedgerController {

    private static final Logger log = LoggerFactory.getLogger(LedgerController.class);

    @Autowired
    private LedgerService ledgerService;

    @GetMapping
    @PreAuthorize("isAuthenticated()") // Or more specific role like hasRole('RESIDENT') or #userId == authentication.principal.id
    public ResponseEntity<List<LedgerEntryDto>> getLedger(
            @RequestParam @NotBlank String userId,
            @RequestParam @NotBlank String unitId, // Resident might have multiple units, so specify
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {

        log.info("GET /api/ledger called for User ID: {}, Unit ID: {}, From: {}, To: {}", userId, unitId, fromDate, toDate);

        if (fromDate.isAfter(toDate)) {
            log.warn("Invalid date range: fromDate {} is after toDate {}.", fromDate, toDate);
            return ResponseEntity.badRequest().body(null); // Or throw an exception
        }

        List<LedgerEntryDto> ledgerEntries = ledgerService.getLedgerForUserAndUnit(userId, unitId, fromDate, toDate);
        log.info("Returning {} ledger entries.", ledgerEntries.size());
        return ResponseEntity.ok(ledgerEntries);
    }
}
