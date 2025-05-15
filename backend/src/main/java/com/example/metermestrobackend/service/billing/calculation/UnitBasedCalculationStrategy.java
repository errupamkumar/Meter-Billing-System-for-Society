/*
package com.example.metermestrobackend.service.billing.calculation;

import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.Unit;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class UnitBasedCalculationStrategy implements BillingCalculationStrategy {

    @Override
    public BigDecimal calculateUnitCharge(BillItemConfig config, Unit unit, BigDecimal totalComplexCost, HousingComplex complex) {
        if (complex == null || complex.getUnits() == null || complex.getUnits().isEmpty()) {
            return BigDecimal.ZERO; // No units to divide among
        }

        int numberOfUnits = complex.getUnits().size();

        if (numberOfUnits == 0) {
            return BigDecimal.ZERO; // Avoid division by zero
        }

        // Divide the total complex cost equally among all units
        return totalComplexCost.divide(BigDecimal.valueOf(numberOfUnits), 2, RoundingMode.HALF_UP);
    }

    @Override
    public String getBasis() {
        return "UNIT";
    }
}*/
