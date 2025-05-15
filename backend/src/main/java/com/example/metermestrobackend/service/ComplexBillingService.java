package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.Building;
import com.example.metermestrobackend.model.Meter;
import com.example.metermestrobackend.model.MeterReading;
import com.example.metermestrobackend.model.GlobalSettings;
import com.example.metermestrobackend.repository.BuildingRepository;
import com.example.metermestrobackend.repository.MeterRepository;
import com.example.metermestrobackend.repository.MeterReadingRepository;
import com.example.metermestrobackend.service.GlobalSettingsService; // Assuming you have a service for GlobalSettings
import com.example.metermestrobackend.utils.ResidentUtils; // Our new utility class
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ComplexBillingService {

    @Autowired
    private MeterRepository meterRepository;

    @Autowired
    private MeterReadingRepository meterReadingRepository;

    @Autowired
    private BuildingRepository buildingRepository;

    @Autowired
    private GlobalSettingsService globalSettingsService; // Service to get global settings

    @Autowired
    private ResidentUtils residentUtils; // Our utility class

    /**
     * Calculates the dynamic rate for the Electricity Reimbursement Charge for a given complex.
     * @param complexId The ID of the housing complex.
     * @param billingPeriodEndDate The end date of the current billing period.
     * @return The calculated dynamic rate.
     * @throws RuntimeException if required data is not found or calculation is not possible.
     */
    public BigDecimal calculateElectricityReimbursementRate(String complexId, LocalDateTime billingPeriodEndDate) {
        // 1. Get common meters for the complex
        List<Meter> commonMeters = meterRepository.findByComplexIdAndType(complexId, Meter.MeterType.COMPLEX_COMMON); // Assuming you have an isCommon field in Meter

        if (commonMeters.isEmpty()) {
            // Handle case where no common meters are found for the complex
            throw new RuntimeException("No common meters found for complex: " + complexId);
        }

        // 2. Get meter readings for the current and previous billing periods
        LocalDateTime billingPeriodStartDate = billingPeriodEndDate.minusMonths(1); // Assuming monthly billing

        BigDecimal currentReadingTotal = BigDecimal.ZERO;
        BigDecimal lastReadingTotal = BigDecimal.ZERO;

        for (Meter meter : commonMeters) {
            // Get the latest reading within the current billing period
            Optional<MeterReading> currentReading = meterReadingRepository.findFirstByMeterIdAndReadingDateLessThanEqualOrderByReadingDateDesc(meter.getId(), billingPeriodEndDate);

            // Get the latest reading before the current billing period
            //Optional<MeterReading> lastReading = meterReadingRepository.findFirstByMeterIdAndReadingDateTimeBeforeOrderByReadingDateTimeDesc(meter.getId(), billingPeriodStartDate);
            Optional<MeterReading> lastReading = meterReadingRepository.findFirstByMeterIdAndReadingDateLessThanEqualOrderByReadingDateDesc(meter.getId(), billingPeriodEndDate);
            if (currentReading.isPresent()) {
                currentReadingTotal = currentReadingTotal.add(currentReading.get().getReadingValue()); // Use BigDecimal.add() and your actual method name
            } else {
                // Handle case where no reading is found in the current period
                // Depending on requirements, you might skip this meter, log a warning, or throw an exception
            }

            if (lastReading.isPresent()) {
                lastReadingTotal = lastReadingTotal.add(lastReading.get().getReadingValue()); // Use BigDecimal.add() and your actual method name
            } else {
                // Handle case where no reading is found in the previous period
                // Depending on requirements, you might use 0 or skip this meter
            }
        }

        BigDecimal readingDifference = currentReadingTotal.subtract(lastReadingTotal); // Use BigDecimal.subtract()

        readingDifference = BigDecimal.valueOf(15000);
        System.out.println(readingDifference);

        // 3. Get the global electricity rate
        GlobalSettings globalSettings = globalSettingsService.getGlobalSettings();
        BigDecimal electricityRatePerKwh = BigDecimal.valueOf(globalSettings.getElectricityRate()); // Ensure this returns BigDecimal
        System.out.println(electricityRatePerKwh);

        // 4. Calculate the total weighted capacity units for the complex
        // This is the crucial part based on our discussion and the potential ambiguity.
        // For now, let's use the logic based on building meter capacity and active residents per building.
        // **NOTE:** This implementation assumes you have a way to get all buildings in a complex
        // and access their meter capacity and count active residents per building.
        // You may need to inject BuildingRepository or another service here.
        BigDecimal totalWeightedCapacityUnits = BigDecimal.ZERO; // Change to BigDecimal.ZERO

        // Placeholder: You need to implement getting buildings for a complex and iterating through them
        List<Building> buildingsInComplex = buildingRepository.findByHousingComplexId(complexId);
         for (Building building : buildingsInComplex) {
             System.out.println('1');
             BigDecimal activeResidentsInBuilding = BigDecimal.valueOf(residentUtils.countActiveResidentsInBuilding(building.getId()));
             System.out.println(activeResidentsInBuilding);

             BigDecimal meterCapacity = BigDecimal.valueOf(building.getMeterCapacityWatts());
             System.out.println(meterCapacity);

             BigDecimal totalCapacityForBuilding = activeResidentsInBuilding.multiply(meterCapacity);
             System.out.println(totalCapacityForBuilding);

             totalWeightedCapacityUnits = totalWeightedCapacityUnits.add(totalCapacityForBuilding);
             System.out.println(totalWeightedCapacityUnits);

             // totalWeightedCapacityUnits += building.getMeterCapacityWatts() * activeResidentsInBuilding;
         }

        // 5. Calculate the dynamic rate
        if (totalWeightedCapacityUnits.compareTo(BigDecimal.ZERO) <= 0) { // Use BigDecimal.compareTo()
            throw new RuntimeException("Total weighted capacity units is zero or negative for complex: " + complexId);
        }
        System.out.println(totalWeightedCapacityUnits);

        BigDecimal dynamicRate = readingDifference.multiply(electricityRatePerKwh).divide(totalWeightedCapacityUnits, 10, BigDecimal.ROUND_HALF_UP); // Use BigDecimal methods for calculations and handle division scale

        return dynamicRate;
    }

    // You might need other helper methods here
}