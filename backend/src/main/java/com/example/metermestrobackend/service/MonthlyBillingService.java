
package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.MonthlyBillGenerationRequestDto;
import com.example.metermestrobackend.dto.MonthlyBillGenerationResponseDto;
import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.*;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class MonthlyBillingService {

    private static final Logger log = LoggerFactory.getLogger(MonthlyBillingService.class);

    @Autowired
    private HousingComplexRepository housingComplexRepository;
    @Autowired
    private UnitRepository unitRepository;
    @Autowired
    private MeterService meterService;
    @Autowired
    private GlobalSettingsService globalSettingsService;
    @Autowired
    private BillItemConfigRepository billItemConfigRepository;
    @Autowired
    private BillingService billingService; // To reuse individual bill generation logic
    @Autowired
    private BillRepository billRepository;


    @Transactional
    public MonthlyBillGenerationResponseDto generateBillsForComplex(MonthlyBillGenerationRequestDto request) {
        log.info("Starting monthly bill generation for Complex ID: {}, Period: {}/{}",
                request.getComplexId(), request.getBillMonth(), request.getBillYear());

        HousingComplex complex = housingComplexRepository.findById(request.getComplexId())
                .orElseThrow(() -> new EntityNotFoundException("HousingComplex not found with ID: " + request.getComplexId()));

        GlobalSettings settings = globalSettingsService.getGlobalSettings();
        BigDecimal globalElectricityRate = BigDecimal.valueOf(settings.getElectricityRate());

        List<Unit> unitsInComplex;
        if (request.getTargetUnitIds() != null && !request.getTargetUnitIds().isEmpty()) {
            unitsInComplex = unitRepository.findAllById(request.getTargetUnitIds());
            // Optional: Validate that all targetUnitIds belong to the specified complex
            unitsInComplex = unitsInComplex.stream()
                    .filter(unit -> unit.getBuilding().getHousingComplex().getId().equals(complex.getId()))
                    .collect(Collectors.toList());
            log.info("Processing {} specified units in complex {}", unitsInComplex.size(), complex.getId());
        } else {
            unitsInComplex = complex.getBuildings().stream()
                    .flatMap(building -> building.getUnits().stream())
                    .collect(Collectors.toList());
            log.info("Processing all {} units in complex {}", unitsInComplex.size(), complex.getId());
        }


        if (unitsInComplex.isEmpty()) {
            log.warn("No units found to process for complex {}", complex.getId());
            return new MonthlyBillGenerationResponseDto(0, 0, 0, BigDecimal.ZERO, "No units found in the complex or specified targets.");
        }

        // Calculate total weighted capacity for the entire complex (used for common electricity distribution)
        BigDecimal totalComplexWeightedCapacity = BigDecimal.ZERO;
        for (Building building : complex.getBuildings()) {
            if (building.getMeterCapacityWatts() == null || building.getMeterCapacityWatts() <= 0) {
                log.warn("Building {} in complex {} has no or invalid meter capacity. Skipping for weighted capacity calculation.", building.getId(), complex.getId());
                continue;
            }
            BigDecimal buildingCapacity = BigDecimal.valueOf(building.getMeterCapacityWatts());
            long numResidentsInBuilding = building.getUnits().stream()
                    .mapToLong(unit -> unit.getUnitResidents() != null ? unit.getUnitResidents().size() : 0)
                    .sum();
            if (numResidentsInBuilding > 0) {
                totalComplexWeightedCapacity = totalComplexWeightedCapacity.add(buildingCapacity.multiply(BigDecimal.valueOf(numResidentsInBuilding)));
            }
        }
        log.info("Total complex weighted capacity for {} is: {}", complex.getName(), totalComplexWeightedCapacity);


        // Calculate common electricity usage and cost for the complex
        BigDecimal commonMeterUsageKwh = BigDecimal.ZERO;
        if (request.getTotalCurrentCommonReading() != null && request.getTotalLastCommonReading() != null) {
            commonMeterUsageKwh = request.getTotalCurrentCommonReading().subtract(request.getTotalLastCommonReading());
        } else {
            // Fallback or error if detailed readings are needed but not provided
            log.warn("Aggregated common meter readings not provided for complex {}. Common electricity cost might be zero or inaccurate.", complex.getId());
        }
        BigDecimal totalCommonElectricityCost = commonMeterUsageKwh.multiply(globalElectricityRate).setScale(2, RoundingMode.HALF_UP);
        log.info("Total common electricity cost for complex {}: {} (Usage: {} kWh, Rate: {})",
                complex.getId(), totalCommonElectricityCost, commonMeterUsageKwh, globalElectricityRate);


        int billsGeneratedCount = 0;
        int billsUpdatedCount = 0;
        BigDecimal totalAmountBilledThisRun = BigDecimal.ZERO;

        for (Unit unit : unitsInComplex) {
            try {
                log.debug("Processing unit: {} (ID: {})", unit.getNumber(), unit.getId());

                // This is where we'd integrate the dynamic common charge.
                // For now, generateBillForUnit needs to be adapted or we add items here.
                // Let's assume BillingService.generateBillForUnit is the main orchestrator for an individual bill
                // and it correctly picks up all applicable BillItemConfigs (fixed, area, unit's own usage).
                // The "Electricity Re-imbursement Charge" based on common meters and complex-wide distribution is the tricky part.

                // Step 1: Calculate this unit's share of the common electricity cost
                BigDecimal unitShareOfCommonCost = BigDecimal.ZERO;
                if (totalCommonElectricityCost.compareTo(BigDecimal.ZERO) > 0 && totalComplexWeightedCapacity.compareTo(BigDecimal.ZERO) > 0) {
                    long numResidentsInUnit = unit.getUnitResidents() != null ? unit.getUnitResidents().size() : 0;
                    BigDecimal buildingMeterCapacity = unit.getBuilding().getMeterCapacityWatts() != null ? BigDecimal.valueOf(unit.getBuilding().getMeterCapacityWatts()) : BigDecimal.ZERO;

                    if (numResidentsInUnit > 0 && buildingMeterCapacity.compareTo(BigDecimal.ZERO) > 0) {
                        BigDecimal unitWeightedCapacity = buildingMeterCapacity.multiply(BigDecimal.valueOf(numResidentsInUnit));
                        unitShareOfCommonCost = totalCommonElectricityCost
                                .multiply(unitWeightedCapacity)
                                .divide(totalComplexWeightedCapacity, 2, RoundingMode.HALF_UP);
                        log.debug("Unit {} share of common cost: {}", unit.getNumber(), unitShareOfCommonCost);
                    } else {
                        log.warn("Unit {} or its building has zero residents/capacity. Cannot calculate share of common cost.", unit.getNumber());
                    }
                }

                // How to pass this `unitShareOfCommonCost` and `selectedBillItemConfigIds` into the existing `billingService.generateBillForUnit`?
                // Option A: Modify `generateBillForUnit` to accept these as optional parameters.
                // Option B: Create a new method in `BillingService` like `generateBillForUnitWithMonthlyOverrides`.
                // Option C: The `MonthlyBillGenerationRequestDto` selectedBillItemConfigIds should be used here.
                //           And the `unitShareOfCommonCost` needs to be added as a dynamic line item.

                // For now, let's assume `billingService.generateBillForUnit` just handles the unit's direct meter and fixed/area charges.
                // We will need to *add* the common area charge and selected fixed charges to the bill *after* it's initially generated, or adapt generateBillForUnit.
                // This is complex. Let's simplify: We will first generate the basic bill, then try to add these.

                Optional<Bill> existingBillOpt = billRepository.findByUnitIdAndBillYearAndBillMonth(unit.getId(), request.getBillYear(), request.getBillMonth());
                boolean isNewBill = existingBillOpt.isEmpty();

                Bill bill = billingService.generateBillForUnit(unit.getId(), request.getBillYear(), request.getBillMonth());

                // Now, add the unit's share of common electricity cost as a line item
                // And add selectedBillItemConfigIds as line items if they are not already applied by generateBillForUnit's logic
                // This part requires careful handling to avoid duplicate line items if generateBillForUnit already applies complex-wide configs.

                // TODO: Refine this logic. For now, just assume generateBillForUnit creates/updates.
                if (isNewBill) billsGeneratedCount++; else billsUpdatedCount++;
                totalAmountBilledThisRun = totalAmountBilledThisRun.add(bill.getAmountDue());

            } catch (Exception e) {
                log.error("Failed to generate/update bill for unit {} (ID: {}): {}", unit.getNumber(), unit.getId(), e.getMessage(), e);
                // Collect errors to report back
            }
        }

        String message = String.format("Processed %d units. Generated %d new bills, Updated %d existing bills. Total amount billed: %.2f",
                unitsInComplex.size(), billsGeneratedCount, billsUpdatedCount, totalAmountBilledThisRun);
        log.info(message);
        return new MonthlyBillGenerationResponseDto(billsGeneratedCount, billsUpdatedCount, unitsInComplex.size(), totalAmountBilledThisRun, message);
    }
}
