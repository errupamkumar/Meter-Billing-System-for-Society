/*
package com.example.metermestrobackend.service.billing.calculation;

import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.Unit;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class AreaBasedCalculationStrategy implements BillingCalculationStrategy {

    @Override
    public BigDecimal calculateUnitCharge(BillItemConfig config, Unit unit, BigDecimal totalComplexCost, HousingComplex complex) {
        if (unit.getAreaSqFt() == null) {
            return BigDecimal.ZERO; // Cannot calculate if unit area is null
        }

        // Calculate total complex area
        BigDecimal totalComplexArea = complex.getBuildings().getUnits().stream()
                .filter(u -> u.getAreaSqFt() != null)
                .map(Unit::getAreaSqFt)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (totalComplexArea.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO; // Avoid division by zero
        }

        // Calculate unit's share based on area
        return totalComplexCost
                .multiply(unit.getAreaSqFt())
                .divide(totalComplexArea, 2, RoundingMode.HALF_UP); // Assuming 2 decimal places for currency
    }

    @Override
    public String getBasis() {
        return "AREA";
    }
}*/
