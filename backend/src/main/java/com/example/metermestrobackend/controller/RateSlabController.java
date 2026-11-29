package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.model.RateSlab;
import com.example.metermestrobackend.service.SlabTariffService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Manage telescopic (slab) tariffs for a bill-item config and preview the resulting charge.
 * Reads are available to authenticated members; writes require a society admin/staff. Tenant-scoped.
 */
@RestController
@RequestMapping("/api/billing-config/{configId}/slabs")
public class RateSlabController {

    private final SlabTariffService slabTariffService;

    public RateSlabController(SlabTariffService slabTariffService) {
        this.slabTariffService = slabTariffService;
    }

    @GetMapping
    public ResponseEntity<List<RateSlab>> list(@PathVariable String configId) {
        return ResponseEntity.ok(slabTariffService.getSlabs(configId));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('BILLING_CONFIGURE')")
    public ResponseEntity<RateSlab> add(@PathVariable String configId, @RequestBody RateSlab slab) {
        slab.setBillItemConfigId(configId);
        return ResponseEntity.ok(slabTariffService.addSlab(slab));
    }

    @DeleteMapping("/{slabId}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('BILLING_CONFIGURE')")
    public ResponseEntity<Void> delete(@PathVariable String configId, @PathVariable String slabId) {
        slabTariffService.deleteSlab(slabId);
        return ResponseEntity.noContent().build();
    }

    /** Preview the telescopic charge for a given consumption. */
    @GetMapping("/preview")
    public ResponseEntity<Map<String, Object>> preview(@PathVariable String configId,
                                                       @RequestParam BigDecimal units) {
        return ResponseEntity.ok(Map.of(
                "units", units,
                "charge", slabTariffService.calculateCharge(configId, units)
        ));
    }
}
