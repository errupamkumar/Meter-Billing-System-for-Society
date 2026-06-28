package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.RateSlab;
import com.example.metermestrobackend.repository.RateSlabRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SlabTariffServiceTest {

    @Mock
    private RateSlabRepository rateSlabRepository;

    @InjectMocks
    private SlabTariffService service;

    private RateSlab slab(String from, String to, String rate) {
        RateSlab s = new RateSlab();
        s.setFromUnits(new BigDecimal(from));
        s.setToUnits(to == null ? null : new BigDecimal(to));
        s.setRatePerUnit(new BigDecimal(rate));
        return s;
    }

    @Test
    void computesTelescopicChargeAcrossBands() {
        when(rateSlabRepository.findByBillItemConfigIdOrderByFromUnitsAsc("c"))
                .thenReturn(List.of(slab("0", "100", "5"), slab("100", "300", "7"), slab("300", null, "10")));

        // 250 -> 100*5 + 150*7 = 1550
        assertEquals(0, new BigDecimal("1550").compareTo(service.calculateCharge("c", new BigDecimal("250"))));
        // 400 -> 100*5 + 200*7 + 100*10 = 2900
        assertEquals(0, new BigDecimal("2900").compareTo(service.calculateCharge("c", new BigDecimal("400"))));
        // 50 -> 50*5 = 250 (only first band)
        assertEquals(0, new BigDecimal("250").compareTo(service.calculateCharge("c", new BigDecimal("50"))));
    }

    @Test
    void zeroUsageIsZeroAndShortCircuits() {
        assertEquals(0, BigDecimal.ZERO.compareTo(service.calculateCharge("c", BigDecimal.ZERO)));
    }

    @Test
    void noSlabsMeansZeroCharge() {
        when(rateSlabRepository.findByBillItemConfigIdOrderByFromUnitsAsc("x")).thenReturn(List.of());
        assertEquals(0, BigDecimal.ZERO.compareTo(service.calculateCharge("x", new BigDecimal("100"))));
    }
}
