package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.*;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Month;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

// Import NumberToWordsConverter (assuming it exists in a utility package)
// import com.example.metermestrobackend.util.NumberToWordsConverter;


@Service
public class BillingService {

    private static final Logger log = LoggerFactory.getLogger(BillingService.class);

    @Autowired
    private BillRepository billRepository;
    @Autowired
    private BillDetailsLineItemRepository billDetailsLineItemRepository;
    @Autowired
    private BillItemConfigRepository billItemConfigRepository;
    @Autowired
    private UnitRepository unitRepository;
    @Autowired
    private MeterService meterService; // Use MeterService for reading logic
    @Autowired
    private UnitResidentRepository unitResidentRepository;
    @Autowired
    private GlobalSettingsService globalSettingsService; // Assuming a service for global settings


    // Placeholder for Number to Words conversion - Replace with a proper library
    private String numberToWords(BigDecimal number) {
        if (number == null) return "Zero Only";
        // Example: Use a library like ICU4J or a custom implementation
        // For now, simple placeholder:
         long longVal = number.longValue();
         int decimalVal = number.remainder(BigDecimal.ONE).multiply(new BigDecimal(100)).intValue();
         String words = "Number " + longVal;
         if (decimalVal > 0) {
             words += " and Cents " + decimalVal;
         }
         return words + " Only";
        // return NumberToWordsConverter.convert(number);
    }


    @Transactional
    public Bill generateBillForUnit(String unitId, int year, int month) {
        log.info("Starting bill generation for Unit ID: {}, Period: {}/{}", unitId, month, year);

        Unit unit = unitRepository.findById(unitId)
                .orElseThrow(() -> {
                     log.error("Unit not found with ID: {}", unitId);
                     return new EntityNotFoundException("Unit not found with ID: " + unitId);
                 });
        log.debug("Found Unit: {}", unit.getNumber());

        if (unit.getBuilding() == null || unit.getBuilding().getHousingComplex() == null) {
            log.error("Unit {} is missing Building or HousingComplex association.", unitId);
            throw new IllegalStateException("Unit is missing essential Building or HousingComplex association.");
        }

        String complexId = unit.getBuilding().getHousingComplex().getId();
        String buildingType = unit.getBuilding().getType();
        log.debug("Unit Complex ID: {}, Building Type: {}", complexId, buildingType);

        // Check if unit is vacant
        List<UnitResident> residents = unitResidentRepository.findByUnitId(unitId);
        if (residents.isEmpty()) {
           log.warn("Unit {} is vacant. Cannot generate bill.", unitId);
           throw new IllegalStateException("Cannot generate bill for vacant unit: " + unit.getNumber());
        }
        // User primaryResident = findPrimaryResident(residents); // Get primary resident for bill details

        LocalDate billingPeriodStart = LocalDate.of(year, month, 1);
        LocalDate billingPeriodEnd = billingPeriodStart.withDayOfMonth(billingPeriodStart.lengthOfMonth());
        LocalDate previousPeriodEnd = billingPeriodStart.minusMonths(1).withDayOfMonth(billingPeriodStart.minusMonths(1).lengthOfMonth());
        LocalDate billGenerationDate = billingPeriodStart.plusMonths(1).withDayOfMonth(1); // Bill date is 1st of next month
        LocalDate dueDate = billingPeriodStart.plusMonths(1).withDayOfMonth(25); // Due date is 25th of next month
        log.debug("Billing Period: {} to {}", billingPeriodStart, billingPeriodEnd);

        // 1. Fetch Global Settings
        GlobalSettingsService.GlobalBillingSettings settings = globalSettingsService.getCurrentSettings();
        // Use record accessor method gstRate() instead of getGstRate()
        BigDecimal gstRateDecimal = settings.gstRate().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
        BigDecimal cgstRate = gstRateDecimal.divide(BigDecimal.valueOf(2), 4, RoundingMode.HALF_UP);
        BigDecimal sgstRate = gstRateDecimal.divide(BigDecimal.valueOf(2), 4, RoundingMode.HALF_UP);
        log.debug("Fetched Global Settings: GST Rate={}%, CGST={}, SGST={}", settings.gstRate(), cgstRate.multiply(BigDecimal.valueOf(100)), sgstRate.multiply(BigDecimal.valueOf(100)));


        // 2. Fetch Applicable Bill Item Configs
        List<BillItemConfig> applicableConfigs = billItemConfigRepository.findApplicableConfigs(billingPeriodStart, complexId, buildingType);
        if (applicableConfigs.isEmpty()) {
            log.error("No applicable billing configurations found for Unit ID: {}, Period: {}/{}", unitId, month, year);
            throw new RuntimeException("No applicable billing configurations found for the selected criteria and period.");
        }
        log.debug("Found {} applicable BillItemConfigs", applicableConfigs.size());


        // 3. Calculate Electricity Usage (if applicable)
        MeterReading startReading = null, endReading = null;
        BigDecimal usageKwh = BigDecimal.ZERO;
        BigDecimal electricityCharge = BigDecimal.ZERO;
        BillItemConfig electricityConfig = null;

        Optional<Meter> meterOpt = meterService.getMetersForUnit(unitId).stream().findFirst(); // Assuming one meter per unit for now
        if (meterOpt.isPresent()) {
            Meter meter = meterOpt.get();
            log.debug("Found Meter ID: {}", meter.getId());
            // Find reading at or before the end of the *current* period
            endReading = meterService.getReadingBeforeOrOnDate(meter.getId(), billingPeriodEnd.atTime(23, 59, 59)).orElse(null);
            // Find reading at or before the end of the *previous* period
            startReading = meterService.getReadingBeforeOrOnDate(meter.getId(), previousPeriodEnd.atTime(23, 59, 59)).orElse(null);

            log.debug("End Reading candidate: {}", endReading != null ? endReading.getId() + " (" + endReading.getReadingValue() + " on " + endReading.getReadingDate() + ")" : "None");
            log.debug("Start Reading candidate: {}", startReading != null ? startReading.getId() + " (" + startReading.getReadingValue() + " on " + startReading.getReadingDate() + ")" : "None");


            if (startReading != null && endReading != null && endReading.getReadingValue().compareTo(startReading.getReadingValue()) >= 0) {
                usageKwh = endReading.getReadingValue().subtract(startReading.getReadingValue());
                log.debug("Calculated Usage: {} kWh", usageKwh);

                electricityConfig = applicableConfigs.stream()
                        .filter(cfg -> cfg.getCalculationBasis() == BillItemConfig.CalculationBasis.USAGE && "kWh".equalsIgnoreCase(cfg.getRateUnit()))
                        .findFirst().orElse(null);

                if (electricityConfig != null) {
                    electricityCharge = usageKwh.multiply(electricityConfig.getRate()).setScale(2, RoundingMode.HALF_UP);
                    log.debug("Electricity Charge calculated: {} (Rate: {})", electricityCharge, electricityConfig.getRate());
                } else {
                    log.warn("No 'kWh' based BillItemConfig found for electricity charge calculation.");
                }
            } else if (startReading != null && endReading != null) {
                log.warn("End reading {} is less than start reading {} for meter {}. Setting usage to 0.", endReading.getReadingValue(), startReading.getReadingValue(), meter.getId());
            } else {
                log.warn("Could not find sufficient start/end readings for meter {} for period {}/{}. Usage set to 0.", meter.getId(), month, year);
            }
        } else {
            log.warn("No meter found for Unit ID: {}. Electricity usage cannot be calculated.", unitId);
        }


        // 4. Calculate Line Items
        List<BillDetailsLineItem> lineItems = new ArrayList<>();
        BigDecimal currentTaxableTotal = BigDecimal.ZERO;
        BigDecimal currentNonTaxableTotal = BigDecimal.ZERO;
        BigDecimal unitArea = unit.getAreaSqFt() != null ? unit.getAreaSqFt() : BigDecimal.ZERO;

        if (unit.getAreaSqFt() == null || unit.getAreaSqFt().compareTo(BigDecimal.ZERO) <= 0) {
            log.warn("Unit {} has invalid area: {}. Area-based charges might be zero.", unit.getNumber(), unit.getAreaSqFt());
        }

        for (BillItemConfig config : applicableConfigs) {
            BigDecimal quantity = null;
            BigDecimal itemTotal = BigDecimal.ZERO;

            switch (config.getCalculationBasis()) {
                case AREA:
                    quantity = unitArea;
                    itemTotal = config.getRate().multiply(quantity).setScale(2, RoundingMode.HALF_UP);
                    log.trace("Line Item (Area): '{}', Rate={}, Qty={}, Total={}", config.getDescription(), config.getRate(), quantity, itemTotal);
                    break;
                case FIXED_AMOUNT:
                    quantity = BigDecimal.ONE;
                    itemTotal = config.getRate().setScale(2, RoundingMode.HALF_UP);
                    log.trace("Line Item (Fixed): '{}', Rate={}, Qty={}, Total={}", config.getDescription(), config.getRate(), quantity, itemTotal);
                    break;
                case USAGE:
                    if (config.equals(electricityConfig) && usageKwh.compareTo(BigDecimal.ZERO) > 0) {
                        quantity = usageKwh;
                        itemTotal = electricityCharge; // Use pre-calculated charge
                        log.trace("Line Item (Usage): '{}', Rate={}, Qty={}, Total={}", config.getDescription(), config.getRate(), quantity, itemTotal);
                    } else {
                        log.trace("Skipping usage item '{}' as it's not the matched electricity config or usage is zero.", config.getDescription());
                        continue; // Skip if not the matched electricity config or usage is 0
                    }
                    break;
                default:
                     log.warn("Unknown calculation basis: {} for config ID: {}", config.getCalculationBasis(), config.getId());
                    continue; // Skip unknown basis
            }

            BillDetailsLineItem line = new BillDetailsLineItem();
            line.setBillItemConfig(config); // Link to config
            line.setDescription(config.getDescription());
            line.setRate(config.getRate());
            line.setRateUnit(config.getRateUnit());
            line.setQuantity(quantity);
            line.setCalculationBasis(config.getCalculationBasis());
            line.setTaxable(config.isTaxable());
            line.setDisplayOrder(config.getDisplayOrder());
            line.setSacCode(config.getSacCode());

            if (config.isTaxable()) {
                line.setTaxableAmount(itemTotal);
                line.setNonTaxableAmount(BigDecimal.ZERO);
                currentTaxableTotal = currentTaxableTotal.add(itemTotal);
            } else {
                line.setTaxableAmount(BigDecimal.ZERO);
                line.setNonTaxableAmount(itemTotal);
                currentNonTaxableTotal = currentNonTaxableTotal.add(itemTotal);
            }
            line.setTotal(itemTotal);
            lineItems.add(line);
        }
        log.debug("Calculated Line Items: Count={}, TaxableTotal={}, NonTaxableTotal={}", lineItems.size(), currentTaxableTotal, currentNonTaxableTotal);


        // 5. Calculate Taxes
        BigDecimal totalGst = currentTaxableTotal.multiply(gstRateDecimal).setScale(2, RoundingMode.HALF_UP);
        BigDecimal cgstAmount = totalGst.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
        BigDecimal sgstAmount = totalGst.subtract(cgstAmount); // Ensure total GST matches
        log.debug("Calculated Taxes: TotalGST={}, CGST={}, SGST={}", totalGst, cgstAmount, sgstAmount);


        // 6. Calculate Previous Balance & Total Due
        // TODO: Implement logic to fetch actual previous balance, credits, and delayed charges
        BigDecimal previousDues = BigDecimal.valueOf(8098.00); // MOCK
        BigDecimal credits = BigDecimal.valueOf(7884.00); // MOCK
        BigDecimal delayedCharges = BigDecimal.valueOf(5.00); // MOCK

        BigDecimal balanceCf = previousDues.subtract(credits);
        BigDecimal currentBillTotal = currentTaxableTotal.add(currentNonTaxableTotal).add(totalGst);
        BigDecimal totalAmountDue = balanceCf.add(delayedCharges).add(currentBillTotal);
        log.debug("Financial Summary: PrevDues={}, Credits={}, BalanceCF={}, Delayed={}, CurrentCharges={}, TotalDue={}",
                 previousDues, credits, balanceCf, delayedCharges, currentBillTotal, totalAmountDue);


        // 7. Create Bill Entity
        Bill bill = new Bill();
        bill.setUnit(unit);
        // Generate a unique bill number (implement robust logic)
        String billMonthStr = Month.of(month).getDisplayName(TextStyle.SHORT, Locale.ENGLISH).toUpperCase();
        String yearStr = String.valueOf(year).substring(2);
        String nextYearStr = String.valueOf(year + 1).substring(2);
        // This is a simplified bill number, consider a sequence generator
        bill.setBillNumber(String.format("ARG/%s-%s/%d", yearStr, nextYearStr, System.currentTimeMillis() % 10000));
        bill.setBillDate(billGenerationDate);
        bill.setBillMonth(month);
        bill.setBillYear(year);
        bill.setDueDate(dueDate);
        bill.setBillPeriodStart(billingPeriodStart);
        bill.setBillPeriodEnd(billingPeriodEnd);

        bill.setPreviousDues(previousDues);
        bill.setCredits(credits);
        bill.setBalanceCarriedForward(balanceCf);
        bill.setDelayedPaymentCharges(delayedCharges);
        bill.setCurrentCharges(currentBillTotal);
        bill.setAmountDue(totalAmountDue);
        bill.setAmountDueInWords(numberToWords(totalAmountDue));

        bill.setTaxableAmountTotal(currentTaxableTotal);
        bill.setNonTaxableAmountTotal(currentNonTaxableTotal);
        bill.setCgstRate(cgstRate.multiply(BigDecimal.valueOf(100)));
        bill.setSgstRate(sgstRate.multiply(BigDecimal.valueOf(100)));
        bill.setCgstAmount(cgstAmount);
        bill.setSgstAmount(sgstAmount);
        bill.setTotalGstAmount(totalGst);

        bill.setUsageKwh(usageKwh.compareTo(BigDecimal.ZERO) > 0 ? usageKwh : null);
        bill.setBillingRatePerKwh(electricityConfig != null ? electricityConfig.getRate() : null);
        bill.setStartReading(startReading);
        bill.setEndReading(endReading);

        bill.setStatus(Bill.BillStatus.GENERATED); // Set status after generation
        bill.setGeneratedAt(LocalDateTime.now());

        // Save the bill first to get its ID
        Bill savedBill = billRepository.save(bill);
        log.info("Saved Bill with ID: {}", savedBill.getId());


        // 8. Associate Line Items and Save
        for (BillDetailsLineItem line : lineItems) {
            line.setBill(savedBill); // Set the parent bill
        }
        billDetailsLineItemRepository.saveAll(lineItems);
        log.debug("Saved {} BillDetailsLineItems for Bill ID: {}", lineItems.size(), savedBill.getId());

        // Refetch the bill with details for returning
        return billRepository.findById(savedBill.getId())
             .orElseThrow(() -> new EntityNotFoundException("Failed to refetch generated bill with ID: " + savedBill.getId())); // Should not happen
    }

    private User findPrimaryResident(List<UnitResident> residents) {
        // Prioritize owner, then fall back to the first resident found
        return residents.stream()
                .filter(r -> r.getRelationshipType() == UnitResident.RelationshipType.OWNER)
                .findFirst()
                .map(UnitResident::getUser)
                .orElseGet(() -> residents.isEmpty() ? null : residents.get(0).getUser());
    }

     public Optional<Bill> getBillById(String billId) {
        return billRepository.findById(billId);
    }

     public List<Bill> getBillsForUnit(String unitId) {
        return billRepository.findByUnitIdOrderByBillYearDescBillMonthDesc(unitId);
    }

    // Add methods for updating bill status, recording payments etc.
}
