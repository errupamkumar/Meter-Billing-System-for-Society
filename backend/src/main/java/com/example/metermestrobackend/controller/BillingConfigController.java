package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.BillItemConfigDto;
import com.example.metermestrobackend.dto.CreateBillItemConfigDto;
import com.example.metermestrobackend.dto.UpdateBillItemConfigDto;
import com.example.metermestrobackend.mapper.BillItemConfigMapper;
import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.service.BillingConfigService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize; // Import PreAuthorize
import org.springframework.web.bind.annotation.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/billing-config")
// @PreAuthorize("isAuthenticated()") // Base level - can be more specific per method
public class BillingConfigController {

    private static final Logger log = LoggerFactory.getLogger(BillingConfigController.class);


    @Autowired
    private BillingConfigService billingConfigService;

    @Autowired
    private BillItemConfigMapper billItemConfigMapper;

    @GetMapping
    @PreAuthorize("isAuthenticated()") // Any authenticated user can view configs
    public ResponseEntity<List<BillItemConfigDto>> getAllConfigs() {
        log.info("GET /api/billing-config called");
        List<BillItemConfig> configs = billingConfigService.getAllConfigs();
        return ResponseEntity.ok(billItemConfigMapper.toDto(configs));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()") // Any authenticated user can view a specific config
    public ResponseEntity<BillItemConfigDto> getConfigById(@PathVariable String id) {
        log.info("GET /api/billing-config/{} called", id);
        return billingConfigService.getConfigById(id)
                .map(config -> ResponseEntity.ok(billItemConfigMapper.toDto(config)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('BILLING_CONFIGURE')")
    public ResponseEntity<BillItemConfigDto> createConfig(@Valid @RequestBody CreateBillItemConfigDto createDto) {
        log.info("POST /api/billing-config called");
        log.debug("Request body: {}", createDto);
        BillItemConfig newConfig = billingConfigService.createConfig(createDto);
        log.info("Billing config created with ID: {}", newConfig.getId());
        return new ResponseEntity<>(billItemConfigMapper.toDto(newConfig), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('BILLING_CONFIGURE')")
    public ResponseEntity<BillItemConfigDto> updateConfig(@PathVariable String id, @Valid @RequestBody UpdateBillItemConfigDto updateDto) {
        log.info("PUT /api/billing-config/{} called", id);
        log.debug("Request body: {}", updateDto);
        // Ensure ID in path matches ID in body if present
        if (updateDto.getId() != null && !id.equals(updateDto.getId())) {
            log.warn("Path ID {} does not match body ID {}", id, updateDto.getId());
            return ResponseEntity.badRequest().build(); // Or handle as appropriate
        }
        updateDto.setId(id); // Ensure the ID from the path is used

        return billingConfigService.updateConfig(updateDto)
                .map(updatedConfig -> {
                    log.info("Billing config updated with ID: {}", updatedConfig.getId());
                    return ResponseEntity.ok(billItemConfigMapper.toDto(updatedConfig));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('BILLING_CONFIGURE')")
    public ResponseEntity<Void> deleteConfig(@PathVariable String id) {
        log.info("DELETE /api/billing-config/{} called", id);
        boolean deleted = billingConfigService.deleteConfig(id);
        if (deleted) {
            log.info("Billing config deleted with ID: {}", id);
            return ResponseEntity.noContent().build();
        } else {
            log.warn("Billing config not found for deletion with ID: {}", id);
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/complex/{complexId}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('FINANCE_VIEW')")
    public ResponseEntity<List<BillItemConfigDto>> getConfigsForComplexMonthly(
            @PathVariable String complexId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate billingDate) {
        log.info("GET /api/billing-config/complex/{}?billingDate={} called", complexId, billingDate);
        List<BillItemConfig> configs = billingConfigService.getBillItemConfigsForComplexMonthlyGeneration(complexId, billingDate);
        if (configs.isEmpty()) {
            log.info("No specific or global bill item configs found for complex {} on date {}", complexId, billingDate);
            // Return empty list, it's a valid scenario.
        }
        return ResponseEntity.ok(billItemConfigMapper.toDto(configs));
    }
}
