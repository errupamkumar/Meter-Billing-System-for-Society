package com.example.metermestrobackend.service.billing.calculation;

import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.Unit;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
public class BillingCalculationStrategyFactory {

    private final Map<String, BillingCalculationStrategy> strategies;

    @Autowired
    public BillingCalculationStrategyFactory(List<BillingCalculationStrategy> strategies) {
        this.strategies = strategies.stream()
                .collect(Collectors.toMap(BillingCalculationStrategy::getBasis, Function.identity()));
    }

    public BillingCalculationStrategy getStrategy(String basis) {
        BillingCalculationStrategy strategy = strategies.get(basis.toUpperCase()); // Convert to uppercase to match enum/convention
        if (strategy == null) {
            throw new IllegalArgumentException("Unknown or unsupported calculation basis: " + basis);
        }
        return strategy;
    }
}