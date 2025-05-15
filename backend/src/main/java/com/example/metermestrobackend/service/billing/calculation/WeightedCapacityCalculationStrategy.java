/*
package com.example.metermestrobackend.service.billing.calculation;

import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.Unit;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class WeightedCapacityCalculationStrategy implements BillingCalculationStrategy {

    @Override
    public BigDecimal calculateUnitCharge(BillItemConfig config, Unit unit, BigDecimal totalComplexCost, HousingComplex complex) {
        BigDecimal totalWeightedCapacity = BigDecimal.ZERO;

        // Calculate total weighted capacity for the complex
        if (complex != null && complex.getBuildings() != null) {
            for (var building : complex.getBuildings()) {
                if (building.getUnits() != null) {
                    BigDecimal buildingCapacity = building.getMeterCapacityWatts();
                    BigDecimal buildingResidents = BigDecimal.ZERO;
                    for (var buildingUnit : building.getUnits()) {
                        if (buildingUnit.getNumResidents() != null) {
                            buildingResidents = buildingResidents.add(BigDecimal.valueOf(buildingUnit.getNumResidents()));
                        }
                    }
                    totalWeightedCapacity = totalWeightedCapacity.add(buildingCapacity.multiply(buildingResidents));
                }
            }
        }


        if (totalWeightedCapacity.compareTo(BigDecimal.ZERO) == 0) {
            // Handle case where total weighted capacity is zero to avoid division by zero
            // This might mean no residents or zero capacity buildings in the complex.
            // Depending on business logic, you might distribute cost equally or assign zero charge.
            // Here, we assign zero charge.
            return BigDecimal.ZERO;
        }

        // Calculate the unit's weighted capacity contribution
        BigDecimal unitWeightedCapacity = BigDecimal.ZERO;
        if (unit != null && unit.getBuilding() != null && unit.getNumResidents() != null) {
            BigDecimal buildingCapacity = unit.getBuilding().getMeterCapacityWatts();
            BigDecimal numResidents = BigDecimal.valueOf(unit.getNumResidents());
            unitWeightedCapacity = buildingCapacity.multiply(numResidents);
        } else {
            return BigDecimal.ZERO; // Cannot calculate for this unit
        }


        // Calculate unit's share based on weighted capacity
        return totalComplexCost.multiply(unitWeightedCapacity).divide(totalWeightedCapacity, 2, RoundingMode.HALF_UP);
    }

    @Override
    public String getBasis() {
        return "WEIGHTED_CAPACITY";
    }
}
*/
