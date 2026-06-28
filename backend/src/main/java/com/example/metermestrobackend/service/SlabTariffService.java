package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.RateSlab;
import com.example.metermestrobackend.repository.RateSlabRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Manages telescopic (slab) tariffs and computes charges from them. A consumption value is split
 * across the configured bands and each portion is charged at that band's rate, then summed —
 * the standard way utilities bill water/electricity. Slabs are tenant-scoped.
 */
@Service
public class SlabTariffService {

    private final RateSlabRepository rateSlabRepository;

    public SlabTariffService(RateSlabRepository rateSlabRepository) {
        this.rateSlabRepository = rateSlabRepository;
    }

    public List<RateSlab> getSlabs(String billItemConfigId) {
        return rateSlabRepository.findByBillItemConfigIdOrderByFromUnitsAsc(billItemConfigId);
    }

    /** Whether the config has a telescopic tariff configured (vs. a single flat rate). */
    public boolean hasSlabs(String billItemConfigId) {
        return !rateSlabRepository.findByBillItemConfigIdOrderByFromUnitsAsc(billItemConfigId).isEmpty();
    }

    @Transactional
    public RateSlab addSlab(RateSlab slab) {
        slab.setId(null); // societyId auto-stamped by the tenant listener
        return rateSlabRepository.save(slab);
    }

    @Transactional
    public void deleteSlab(String id) {
        rateSlabRepository.deleteById(id);
    }

    /**
     * Telescopic charge for {@code units} of consumption across the config's slabs.
     * For each band, the portion of consumption that falls inside [from, to) is charged at its rate.
     * Returns ZERO if no slabs are configured (caller falls back to a flat rate).
     */
    public BigDecimal calculateCharge(String billItemConfigId, BigDecimal units) {
        if (units == null || units.signum() <= 0) {
            return BigDecimal.ZERO;
        }
        List<RateSlab> slabs = getSlabs(billItemConfigId);
        BigDecimal total = BigDecimal.ZERO;
        for (RateSlab slab : slabs) {
            BigDecimal from = slab.getFromUnits() == null ? BigDecimal.ZERO : slab.getFromUnits();
            if (units.compareTo(from) <= 0) {
                continue; // consumption doesn't reach this band
            }
            BigDecimal upper = slab.getToUnits() == null ? units : slab.getToUnits().min(units);
            BigDecimal portion = upper.subtract(from);
            if (portion.signum() > 0) {
                total = total.add(portion.multiply(slab.getRatePerUnit()));
            }
        }
        return total;
    }
}
