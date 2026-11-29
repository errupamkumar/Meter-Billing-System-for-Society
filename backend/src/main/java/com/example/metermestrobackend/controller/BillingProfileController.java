package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.BillingProfileDto;
import com.example.metermestrobackend.service.BillingProfileService;
import com.example.metermestrobackend.service.UnitChargeService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Society billing configuration: bill format and rules (every signed-in member of the society may
 * read it, because it shapes how their bill is printed), and unit-specific charges.
 */
@RestController
public class BillingProfileController {

    private final BillingProfileService profiles;
    private final UnitChargeService unitCharges;

    public BillingProfileController(BillingProfileService profiles, UnitChargeService unitCharges) {
        this.profiles = profiles;
        this.unitCharges = unitCharges;
    }

    @GetMapping("/api/billing-profile")
    @PreAuthorize("isAuthenticated()")
    public BillingProfileDto get() {
        return profiles.mine();
    }

    @PutMapping("/api/billing-profile")
    @PreAuthorize("hasRole('ADMIN') or @perm.billing('BILLING_CONFIGURE')")
    public BillingProfileDto update(@Valid @RequestBody BillingProfileDto body) {
        return profiles.update(body);
    }

    @GetMapping("/api/unit-charges")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF') or @perm.billing('FINANCE_VIEW')")
    public List<UnitChargeService.OverrideDto> forHead(@RequestParam String billItemConfigId) {
        return unitCharges.forHead(billItemConfigId);
    }

    @PutMapping("/api/unit-charges")
    @PreAuthorize("hasRole('ADMIN') or @perm.billing('BILLING_CONFIGURE')")
    public UnitChargeService.OverrideDto save(@RequestBody UnitChargeService.OverrideRequest body) {
        return unitCharges.save(body);
    }

    @DeleteMapping("/api/unit-charges/{id}")
    @PreAuthorize("hasRole('ADMIN') or @perm.billing('BILLING_CONFIGURE')")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        unitCharges.delete(id);
        return ResponseEntity.noContent().build();
    }
}
