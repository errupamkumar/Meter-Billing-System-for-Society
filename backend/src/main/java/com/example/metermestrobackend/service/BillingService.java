package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.*;
import com.example.metermestrobackend.dto.CreateNotificationRequestDto; // Import DTO
import jakarta.persistence.EntityNotFoundException;
import org.springframework.transaction.annotation.Transactional; // Use Spring's Transactional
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
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Comparator;
// import com.example.metermestrobackend.util.NumberToWordsConverter;


@Service
public class BillingService {

    private static final Logger log = LoggerFactory.getLogger(BillingService.class);
    private static final String SYSTEM_SENDER_EMAIL = "system@metermestro.com"; // Placeholder for system notifications


    @Autowired
    private BillRepository billRepository;
    @Autowired
    private BillDetailsLineItemRepository billDetailsLineItemRepository;
    @Autowired
    private BillItemConfigRepository billItemConfigRepository;
    @Autowired
    private UnitRepository unitRepository;
    @Autowired
    private MeterService meterService;
    @Autowired
    private UnitResidentRepository unitResidentRepository;
    @Autowired
    private GlobalSettingsService globalSettingsService;
    @Autowired
    private NotificationService notificationService; // Inject NotificationService
    @Autowired
    private UserRepository userRepository;


    // Placeholder for Number to Words conversion - Replace with a proper library
    private String numberToWords(BigDecimal number) {
        if (number == null) return "Zero Only";
        long longVal = number.longValue();
        int decimalVal = number.remainder(BigDecimal.ONE).multiply(new BigDecimal(100)).intValue();
        String words = "Number " + longVal;
        if (decimalVal > 0) {
            words += " and Cents " + decimalVal;
        }
        return words + " Only";
        // return NumberToWordsConverter.convert(number);
    }

    // --- Private Helper Records/Classes for Data Transfer ---
    private record BillingPeriodDetails(
            LocalDate billingPeriodStart,
            LocalDate billingPeriodEnd,
            LocalDate previousPeriodEnd,
            LocalDate billGenerationDate,
            LocalDate dueDate
    ) {}

    private record ElectricityCalculationResult(
            MeterReading startReading,
            MeterReading endReading,
            BigDecimal usageKwh,
            BillItemConfig electricityConfig,
            BigDecimal electricityCharge
    ) {}

    private record TaxCalculationResult(
            BigDecimal totalGst,
            BigDecimal cgstAmount,
            BigDecimal sgstAmount,
            BigDecimal cgstRate,
            BigDecimal sgstRate
    ) {}

    private record BillFinancials(
            BigDecimal previousDues,
            BigDecimal credits,
            BigDecimal balanceCarriedForward,
            BigDecimal delayedPaymentCharges,
            BigDecimal currentCharges, // currentTaxableTotal + currentNonTaxableTotal + totalGst
            BigDecimal totalAmountDue   // balanceCarriedForward + delayedPaymentCharges + currentCharges
    ) {}


    @Transactional // Ensure entire operation is transactional
    public Bill generateBillForUnit(String unitId, int year, int month) {
        log.info("Starting bill generation for Unit ID: {}, Period: {}/{}", unitId, month, year);

        Unit unit = fetchAndValidateUnit(unitId);
        BillingPeriodDetails periodDetails = determineBillingPeriod(year, month);
        GlobalSettingsService.GlobalBillingSettings globalSettings = fetchGlobalSettings();

        List<BillItemConfig> applicableConfigs = fetchApplicableBillConfigs(
                periodDetails.billingPeriodStart(), // Use period start for config validity
                unit.getBuilding().getHousingComplex().getId(),
                unit.getBuilding().getType()
        );

        ElectricityCalculationResult electricityResult = calculateElectricityUsage(
                unit,
                year, month, // Pass year and month for reading fetching
                applicableConfigs
        );

        CalculatedLineItems lineItemCalculation = calculateLineItems(
                unit,
                electricityResult.usageKwh(),
                electricityResult.electricityCharge(),
                electricityResult.electricityConfig(),
                applicableConfigs
        );

        TaxCalculationResult taxResult = calculateTaxes(
                lineItemCalculation.currentTaxableTotal(),
                globalSettings.gstRate()
        );

        BillFinancials financials = calculateFinancialSummary(
                unitId, // Pass unitId to fetch previous bill details
                periodDetails.previousPeriodEnd(), // Pass previous period end to filter previous bills
                lineItemCalculation.currentTaxableTotal(),
                lineItemCalculation.currentNonTaxableTotal(),
                taxResult.totalGst()
        );

        Bill bill = createBillEntity(unit, year, month, periodDetails, electricityResult, taxResult, financials, lineItemCalculation);

        for (BillDetailsLineItem lineItem : lineItemCalculation.lineItems()) {
            lineItem.setBill(bill);
        }
        bill.setDetails(lineItemCalculation.lineItems());

        Bill savedBill = billRepository.save(bill);
        log.info("Saved Bill with ID: {} along with its details.", savedBill.getId());

        // Send "New Bill Generated" notification
        sendNewBillNotification(savedBill);


        Bill finalBill = billRepository.findById(savedBill.getId())
                .orElseThrow(() -> new EntityNotFoundException("Failed to refetch generated bill with ID: " + savedBill.getId()));

        log.debug("Final Bill Details count after refetch: {}", finalBill.getDetails() != null ? finalBill.getDetails().size() : "null");
        return finalBill;
    }

    private Unit fetchAndValidateUnit(String unitId) {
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

        List<UnitResident> residents = unitResidentRepository.findByUnitId(unitId);
        if (residents.isEmpty()) {
            // This check can be adjusted based on whether bills should be generated for vacant units.
            // For now, we allow it, but log a warning.
            log.warn("Unit {} appears to be vacant. Continuing bill generation if fixed charges apply.", unitId);
        }
        return unit;
    }

    private BillingPeriodDetails determineBillingPeriod(int year, int month) {
        LocalDate billingPeriodStart = LocalDate.of(year, month, 1);
        LocalDate billingPeriodEnd = billingPeriodStart.withDayOfMonth(billingPeriodStart.lengthOfMonth());
        LocalDate previousPeriodEnd = billingPeriodStart.minusMonths(1).withDayOfMonth(billingPeriodStart.minusMonths(1).lengthOfMonth());
        LocalDate billGenerationDate = LocalDate.now(); // Bill generated on current date
        LocalDate dueDate = billGenerationDate.plusDays(globalSettingsService.getCurrentSettings().defaultDueDaysOffset() -1); // Due date based on global setting

        log.debug("Billing Period: Start={}, End={}, PrevEnd={}, BillDate={}, DueDate={}",
                billingPeriodStart, billingPeriodEnd, previousPeriodEnd, billGenerationDate, dueDate);
        return new BillingPeriodDetails(billingPeriodStart, billingPeriodEnd, previousPeriodEnd, billGenerationDate, dueDate);
    }

    private GlobalSettingsService.GlobalBillingSettings fetchGlobalSettings() {
        GlobalSettingsService.GlobalBillingSettings settings = globalSettingsService.getCurrentSettings();
        log.debug("Fetched Global Settings: GST Rate={}%, Late Fee={}%", settings.gstRate(), settings.lateFeePercentage());
        return settings;
    }

    private List<BillItemConfig> fetchApplicableBillConfigs(LocalDate billingDate, String complexId, String buildingType) {
        List<BillItemConfig> configs = billItemConfigRepository.findApplicableConfigs(billingDate, complexId, buildingType);
        if (configs.isEmpty()) {
            log.warn("No applicable billing configurations found for Complex ID: {}, Building Type: {}, Date: {}", complexId, buildingType, billingDate);
            // Allow bill generation even with no configs, it will result in a bill with only previous dues or zero if none.
        }
        log.debug("Found {} applicable BillItemConfigs", configs.size());
        return configs;
    }

    private ElectricityCalculationResult calculateElectricityUsage(Unit unit, int billYear, int billMonth, List<BillItemConfig> applicableConfigs) {
        MeterReading startReading = null, endReading = null;
        BigDecimal usageKwh = BigDecimal.ZERO;
        BigDecimal electricityCharge = BigDecimal.ZERO;
        BillItemConfig electricityConfig = null;

        Optional<Meter> meterOpt = meterService.getMetersForUnit(unit.getId()).stream()
                .filter(m -> m.getType() == Meter.MeterType.UNIT)
                .findFirst();

        if (meterOpt.isPresent()) {
            Meter meter = meterOpt.get();
            log.debug("Found Meter ID: {} for Unit ID: {}", meter.getId(), unit.getId());

            // Get reading for current period's end (month specified in request)
            endReading = meterService.getReadingsByMeterAndMonthYear(meter.getId(), billYear, billMonth)
                    .stream().findFirst().orElse(null);

            // Determine previous period for start reading
            LocalDate currentBillPeriodStart = LocalDate.of(billYear, billMonth, 1);
            LocalDate previousBillPeriodEnd = currentBillPeriodStart.minusMonths(1);
            int startReadingYear = previousBillPeriodEnd.getYear();
            int startReadingMonth = previousBillPeriodEnd.getMonthValue();

            startReading = meterService.getReadingsByMeterAndMonthYear(meter.getId(), startReadingYear, startReadingMonth)
                    .stream().findFirst().orElse(null);


            log.debug("End Reading (for {}/{}): {}", billMonth, billYear,
                    endReading != null ? endReading.getId() + " (" + endReading.getReadingValue() + " on " + endReading.getReadingDate() + ")" : "None");
            log.debug("Start Reading (for {}/{}): {}", startReadingMonth, startReadingYear,
                    startReading != null ? startReading.getId() + " (" + startReading.getReadingValue() + " on " + startReading.getReadingDate() + ")" : "None");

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
                log.warn("Could not find sufficient start/end readings for meter {} for period {}/{}. Usage set to 0.", meter.getId(), billMonth, billYear);
            }
        } else {
            log.warn("No UNIT meter found for Unit ID: {}. Electricity usage cannot be calculated.", unit.getId());
        }
        return new ElectricityCalculationResult(startReading, endReading, usageKwh, electricityConfig, electricityCharge);
    }

    private record CalculatedLineItems(List<BillDetailsLineItem> lineItems, BigDecimal currentTaxableTotal, BigDecimal currentNonTaxableTotal) {}

    private CalculatedLineItems calculateLineItems(Unit unit, BigDecimal usageKwh, BigDecimal electricityCharge, BillItemConfig electricityConfig, List<BillItemConfig> applicableConfigs) {
        List<BillDetailsLineItem> lineItems = new ArrayList<>();
        BigDecimal currentTaxableTotal = BigDecimal.ZERO;
        BigDecimal currentNonTaxableTotal = BigDecimal.ZERO;
        BigDecimal unitArea = unit.getAreaSqFt() != null ? unit.getAreaSqFt() : BigDecimal.ZERO;

        if (unit.getAreaSqFt() == null || unit.getAreaSqFt().compareTo(BigDecimal.ZERO) <= 0) {
            log.warn("Unit {} has invalid area: {}. Area-based charges might be zero.", unit.getNumber(), unit.getAreaSqFt());
        }

        for (BillItemConfig config : applicableConfigs) {
            BigDecimal quantity;
            BigDecimal itemTotal;

            switch (config.getCalculationBasis()) {
                case AREA:
                    quantity = unitArea;
                    itemTotal = config.getRate().multiply(quantity).setScale(2, RoundingMode.HALF_UP);
                    break;
                case FIXED_AMOUNT:
                    quantity = BigDecimal.ONE;
                    itemTotal = config.getRate().setScale(2, RoundingMode.HALF_UP);
                    break;
                case USAGE:
                    if (config.equals(electricityConfig) && usageKwh.compareTo(BigDecimal.ZERO) > 0) {
                        quantity = usageKwh;
                        itemTotal = electricityCharge; // Use pre-calculated charge
                    } else {
                        log.trace("Skipping usage item '{}' as it's not the matched electricity config or usage is zero.", config.getDescription());
                        continue;
                    }
                    break;
                default:
                    log.warn("Unknown calculation basis: {} for config ID: {}", config.getCalculationBasis(), config.getId());
                    continue;
            }

            BillDetailsLineItem line = new BillDetailsLineItem();
            line.setBillItemConfig(config);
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
            log.trace("Line Item ({}): '{}', Rate={}, Qty={}, ItemTotal={}, Taxable={}, SAC={}",
                    config.getCalculationBasis(), config.getDescription(), config.getRate(), quantity, itemTotal, config.isTaxable(), config.getSacCode());
        }
        log.debug("Calculated Line Items: Count={}, TaxableTotal={}, NonTaxableTotal={}", lineItems.size(), currentTaxableTotal, currentNonTaxableTotal);
        return new CalculatedLineItems(lineItems, currentTaxableTotal, currentNonTaxableTotal);
    }

    private TaxCalculationResult calculateTaxes(BigDecimal currentTaxableTotal, BigDecimal globalGstRate) {
        BigDecimal gstRateDecimal = globalGstRate.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
        BigDecimal totalGst = currentTaxableTotal.multiply(gstRateDecimal).setScale(2, RoundingMode.HALF_UP);
        BigDecimal cgstAmount = totalGst.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
        BigDecimal sgstAmount = totalGst.subtract(cgstAmount);
        log.debug("Calculated Taxes: GlobalGST Rate={}, TotalGST={}, CGST={}, SGST={}", globalGstRate, totalGst, cgstAmount, sgstAmount);
        return new TaxCalculationResult(totalGst, cgstAmount, sgstAmount, gstRateDecimal.divide(BigDecimal.valueOf(2), 4, RoundingMode.HALF_UP), gstRateDecimal.divide(BigDecimal.valueOf(2), 4, RoundingMode.HALF_UP));
    }

    private BillFinancials calculateFinancialSummary(
            String unitId,
            LocalDate previousPeriodEnd,
            BigDecimal currentTaxableTotal,
            BigDecimal currentNonTaxableTotal,
            BigDecimal totalGst
    ) {
        BigDecimal previousDues = BigDecimal.ZERO;
        BigDecimal credits = BigDecimal.ZERO; // Assuming credits are from payments made after last bill and before this one
        BigDecimal delayedPaymentCharges = BigDecimal.ZERO;

        // Fetch the latest bill for the unit before the current billing period
        // This bill's amountDue becomes the previousDues for the current bill.
        List<Bill> previousBills = billRepository.findByUnitIdOrderByBillYearDescBillMonthDesc(unitId);
        Optional<Bill> lastBillOpt = previousBills.stream()
                .filter(b -> b.getBillPeriodEnd().isBefore(previousPeriodEnd.plusDays(1))) // Bills ending on or before previous period end
                .max(Comparator.comparing(Bill::getBillPeriodEnd));

        if (lastBillOpt.isPresent()) {
            Bill lastBill = lastBillOpt.get();
            BigDecimal lastBillAmountDue = lastBill.getAmountDue();
            BigDecimal paymentsForLastBill = lastBill.getPayments().stream()
                    .map(Payment::getAmountPaid)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal outstandingFromLastBill = lastBillAmountDue.subtract(paymentsForLastBill);
            if (outstandingFromLastBill.compareTo(BigDecimal.ZERO) > 0) {
                previousDues = outstandingFromLastBill;
                // Apply late fee if applicable (based on GlobalSettings and last bill's due date)
                if (lastBill.getDueDate().isBefore(LocalDate.now()) && lastBill.getStatus() != Bill.BillStatus.PAID) {
                    GlobalSettingsService.GlobalBillingSettings settings = globalSettingsService.getCurrentSettings();
                    delayedPaymentCharges = previousDues.multiply(settings.lateFeePercentage().divide(BigDecimal.valueOf(100)))
                            .setScale(2, RoundingMode.HALF_UP);
                }
            } else if (outstandingFromLastBill.compareTo(BigDecimal.ZERO) < 0) {
                credits = outstandingFromLastBill.abs(); // Negative outstanding is a credit
            }
        }
        // Note: A more robust credit system might involve a separate 'CreditLedger' table.

        BigDecimal balanceCf = previousDues.subtract(credits);
        BigDecimal currentBillTotal = currentTaxableTotal.add(currentNonTaxableTotal).add(totalGst);
        BigDecimal totalAmountDue = balanceCf.add(delayedPaymentCharges).add(currentBillTotal);
        log.debug("Financial Summary: PrevDues={}, Credits={}, BalanceCF={}, Delayed={}, CurrentCharges={}, TotalDue={}",
                previousDues, credits, balanceCf, delayedPaymentCharges, currentBillTotal, totalAmountDue);
        return new BillFinancials(previousDues, credits, balanceCf, delayedPaymentCharges, currentBillTotal, totalAmountDue);
    }


    private Bill createBillEntity(Unit unit, int year, int month, BillingPeriodDetails periodDetails,
                                  ElectricityCalculationResult electricityResult, TaxCalculationResult taxResult,
                                  BillFinancials financials, CalculatedLineItems lineItemCalculation) {
        Bill bill = new Bill();
        bill.setUnit(unit);
        String billMonthStr = Month.of(month).getDisplayName(TextStyle.SHORT, Locale.ENGLISH).toUpperCase();
        String yearStr = String.valueOf(year).substring(2);
        String nextYearStr = String.valueOf(year + 1).substring(2);
        // More robust unique bill number generation
        String uniqueSuffix = String.format("%04d", System.nanoTime() % 10000); // Use last 4 digits of nanoTime
        bill.setBillNumber(String.format("ARG/%s-%s/%s-%s", yearStr, nextYearStr, unit.getNumber(), uniqueSuffix));

        bill.setBillDate(periodDetails.billGenerationDate());
        bill.setBillMonth(month);
        bill.setBillYear(year);
        bill.setDueDate(periodDetails.dueDate());
        bill.setBillPeriodStart(periodDetails.billingPeriodStart());
        bill.setBillPeriodEnd(periodDetails.billingPeriodEnd());

        bill.setPreviousDues(financials.previousDues());
        bill.setCredits(financials.credits());
        bill.setBalanceCarriedForward(financials.balanceCarriedForward());
        bill.setDelayedPaymentCharges(financials.delayedPaymentCharges());
        bill.setCurrentCharges(financials.currentCharges());
        bill.setAmountDue(financials.totalAmountDue());
        bill.setAmountDueInWords(numberToWords(financials.totalAmountDue()));

        bill.setTaxableAmountTotal(lineItemCalculation.currentTaxableTotal());
        bill.setNonTaxableAmountTotal(lineItemCalculation.currentNonTaxableTotal());
        bill.setCgstRate(taxResult.cgstRate().multiply(BigDecimal.valueOf(100))); // Store as percentage
        bill.setSgstRate(taxResult.sgstRate().multiply(BigDecimal.valueOf(100))); // Store as percentage
        bill.setCgstAmount(taxResult.cgstAmount());
        bill.setSgstAmount(taxResult.sgstAmount());
        bill.setTotalGstAmount(taxResult.totalGst());

        bill.setUsageKwh(electricityResult.usageKwh().compareTo(BigDecimal.ZERO) > 0 ? electricityResult.usageKwh() : null);
        bill.setBillingRatePerKwh(electricityResult.electricityConfig() != null ? electricityResult.electricityConfig().getRate() : null);
        bill.setStartReading(electricityResult.startReading());
        bill.setEndReading(electricityResult.endReading());

        bill.setStatus(Bill.BillStatus.GENERATED);
        bill.setGeneratedAt(LocalDateTime.now());

        return bill;
    }

    private void sendNewBillNotification(Bill bill) {
        if (bill.getUnit() == null) {
            log.warn("Cannot send new bill notification: Bill {} has no associated unit.", bill.getId());
            return;
        }

        List<UnitResident> residents = unitResidentRepository.findByUnitId(bill.getUnit().getId());
        if (residents.isEmpty()) {
            log.warn("No residents found for unit {} (Bill ID: {}). Cannot send new bill notification.", bill.getUnit().getId(), bill.getId());
            return;
        }

        for (UnitResident unitResident : residents) {
            User residentUser = unitResident.getUser();
            if (residentUser.getStatus() != User.Status.ACTIVE) {
                log.debug("Skipping new bill notification for inactive user {} (Bill ID: {}).", residentUser.getEmail(), bill.getId());
                continue;
            }

            String title = "New Bill Generated";
            String message = String.format(
                    "Hi %s, your new bill #%s for the period %s %d has been generated. Amount due: %.2f. Due Date: %s.",
                    residentUser.getName(),
                    bill.getBillNumber(),
                    Month.of(bill.getBillMonth()).getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                    bill.getBillYear(),
                    bill.getAmountDue(),
                    bill.getDueDate().format(DateTimeFormatter.ofPattern("MMM dd, yyyy"))
            );

            CreateNotificationRequestDto notificationDto = new CreateNotificationRequestDto();
            notificationDto.setTitle(title);
            notificationDto.setMessage(message);
            notificationDto.setTargetType(Notification.TargetType.USER);
            notificationDto.setTargetUserId(residentUser.getId());

            try {
                // Assuming system-generated notifications use a placeholder sender
                notificationService.sendNotification(notificationDto, SYSTEM_SENDER_EMAIL);
                log.info("Sent 'New Bill Generated' notification for Bill ID {} to User {}.", bill.getId(), residentUser.getEmail());
            } catch (Exception e) {
                log.error("Error sending 'New Bill Generated' notification for Bill ID {} to User {}: {}", bill.getId(), residentUser.getEmail(), e.getMessage(), e);
            }
        }
    }


    public Optional<Bill> getBillById(String billId) {
        return billRepository.findById(billId);
    }

    public List<Bill> getBillsForUnit(String unitId) {
        return billRepository.findByUnitIdOrderByBillYearDescBillMonthDesc(unitId);
    }

    @Transactional(readOnly = true)
    public List<Bill> getBillsForUser(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + userEmail));

        List<UnitResident> unitAssociations = unitResidentRepository.findByUserId(user.getId());
        if (unitAssociations.isEmpty()) {
            log.info("User {} is not associated with any units.", userEmail);
            return Collections.emptyList();
        }

        List<String> unitIds = unitAssociations.stream().map(ua -> ua.getUnit().getId()).toList();
        // Fetch bills for all associated units. Could be further refined if a user has many units.
        // For simplicity, fetching all and then sorting.
        List<Bill> allBillsForUserUnits = new ArrayList<>();
        for (String unitId : unitIds) {
            allBillsForUserUnits.addAll(billRepository.findByUnitIdOrderByBillYearDescBillMonthDesc(unitId));
        }
        // Sort all collected bills again if needed, or if the repository query doesn't cover all scenarios
        allBillsForUserUnits.sort(Comparator.comparing(Bill::getBillYear).reversed()
                .thenComparing(Bill::getBillMonth).reversed()
                .thenComparing(Bill::getBillDate).reversed());
        return allBillsForUserUnits;
    }
}



