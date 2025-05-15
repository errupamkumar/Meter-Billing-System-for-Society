package com.example.metermestrobackend.service.billing.calculation;

import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.Unit;

import java.math.BigDecimal;

public interface BillingCalculationStrategy {

    /**
     * Calculates the individual charge for a unit based on the bill item configuration,
     * the specific unit, the total cost for the complex (derived from common meters),
     * and the complex details.
     *
     * @param config The BillItemConfig for the dynamic charge.
     * @param unit The Unit for which the charge is being calculated.
     * @param totalComplexCost The total cost for the complex based on common meter usage.
     * @param complex The Complex to which the unit belongs.
     * @return The calculated BigDecimal charge for the unit.
     */
    BigDecimal calculateUnitCharge(BillItemConfig config, Unit unit, BigDecimal totalComplexCost, HousingComplex complex);

    /**
     * Returns the string identifier for the calculation basis implemented by this strategy.
     * This should correspond to the values in the BillItemConfig.CalculationBasis enum.
     *
     * @return The string representation of the calculation basis.
     */
    String getBasis();
}