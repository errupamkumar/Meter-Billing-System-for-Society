package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.*;
import com.example.metermestrobackend.dto.CreateNotificationRequestDto;
import com.example.metermestrobackend.dto.UnitBillingStatusDto; // Import DTO
import com.example.metermestrobackend.finance.service.SequenceService;
import com.example.metermestrobackend.service.billing.AmountInWords;
import com.example.metermestrobackend.service.billing.BillMath;
import com.example.metermestrobackend.service.billing.BillNumberFormat;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.Month;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Comparator;
import java.util.UUID;
import java.util.Locale; // Import Locale


@Service
public class BillingService {

    private static final Logger log = LoggerFactory.getLogger(BillingService.class);
    private static final String SYSTEM_SENDER_EMAIL = "system@metermestro.com";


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
    private SlabTariffService slabTariffService;
    @Autowired
    private NotificationService notificationService;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private LedgerService ledgerService; // Inject LedgerService

    @Autowired
    private ComplexBillingService complexBillingService;

    /** Society billing rules and bill format (numbering, dates, interest, rounding, GST, layout). */
    @Autowired
    private BillingProfileService billingProfileService;

    @Autowired
    private UnitChargeOverrideRepository unitChargeOverrideRepository;

    @Autowired
    private SequenceService sequenceService;


    /** Amount in words, Indian system ("Rupees Three Thousand Two Hundred Eighty-Four Only"). */
    private String numberToWords(BigDecimal number) {
        return AmountInWords.rupees(number);
    }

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
            BigDecimal currentCharges,
            BigDecimal totalAmountDue,
            BigDecimal roundOff
    ) {}

    private record CalculatedLineItems(List<BillDetailsLineItem> lineItems, BigDecimal currentTaxableTotal, BigDecimal currentNonTaxableTotal) {}


    @Transactional
    public Bill generateBillForUnit(String unitId, int year, int month) {
        log.info("Starting bill generation/update for Unit ID: {}, Period: {}/{}", unitId, month, year);

        Unit unit = fetchAndValidateUnit(unitId);
        BillingProfile profile = billingProfileService.forSociety(unit.getBuilding().getHousingComplex().getId());
        BillingPeriodDetails periodDetails = determineBillingPeriod(year, month, profile);
       // GlobalSettingsService.GlobalBillingSettings globalSettings = fetchGlobalSettings();
        GlobalSettings globalSettings = fetchGlobalSettings();

        List<BillItemConfig> applicableConfigs = fetchApplicableBillConfigs(
                periodDetails.billingPeriodStart(),
                unit.getBuilding().getHousingComplex().getId(),
                unit.getBuilding().getType()
        );

        if (applicableConfigs.isEmpty()) {
            log.error("No applicable billing configurations found for Unit ID: {}, Complex: {}, Building Type: {}. Cannot generate/update bill.",
                    unitId, unit.getBuilding().getHousingComplex().getId(), unit.getBuilding().getType());
            throw new RuntimeException("No applicable billing configurations found for the selected criteria and period.");
        }


        ElectricityCalculationResult electricityResult = calculateElectricityUsage(
                unit,
                year, month,
                applicableConfigs
        );

        CalculatedLineItems lineItemCalculation = calculateLineItems(
                unit,
                electricityResult.usageKwh(),
                electricityResult.electricityCharge(),
                electricityResult.electricityConfig(),
                applicableConfigs,
                profile
        );

        TaxCalculationResult taxResult = calculateTaxes(
                lineItemCalculation.currentTaxableTotal(),
                // Societies not registered under GST bill without tax, whatever the heads say.
                profile.isGstApplicable() ? BigDecimal.valueOf(globalSettings.getGstRate()) : BigDecimal.ZERO
        );

        BillFinancials financials = calculateFinancialSummary(
                unitId,
                periodDetails.previousPeriodEnd(),
                lineItemCalculation.currentTaxableTotal(),
                lineItemCalculation.currentNonTaxableTotal(),
                taxResult.totalGst(),
                profile,
                periodDetails.billGenerationDate()
        );

        Optional<Bill> existingBillOpt = billRepository.findByUnitIdAndBillYearAndBillMonth(unitId, year, month);
        Bill bill;
        boolean isNewBill = existingBillOpt.isEmpty();

        if (isNewBill) {
            log.info("No existing bill found for Unit ID: {}, Period: {}/{}. Creating new bill.", unitId, month, year);
            bill = new Bill();
            bill.setUnit(unit);
            bill.setBillNumber(generateBillNumber(unit, year, month, profile));
            bill.setStatus(Bill.BillStatus.GENERATED);
        } else {
            log.info("Existing bill found for Unit ID: {}, Period: {}/{}. Updating bill ID: {}.", unitId, month, year, existingBillOpt.get().getId());
            bill = existingBillOpt.get();
            bill.getDetails().clear();
            bill.setStatus(Bill.BillStatus.GENERATED);
        }

        populateBillEntity(bill, unit, year, month, periodDetails, electricityResult, taxResult, financials, lineItemCalculation.currentTaxableTotal(), lineItemCalculation.currentNonTaxableTotal());
        bill.setInterestLabel(BillingProfileService.interestLabel(profile));

        for (BillDetailsLineItem lineItem : lineItemCalculation.lineItems()) {
            lineItem.setBill(bill);
        }
        // Instead of bill.setDetails(), clear and add to the managed collection
        // If it's a new bill, bill.getDetails() is an empty ArrayList, addAll works.
        // If it's an existing bill, we cleared it above, so addAll works.
        bill.getDetails().addAll(lineItemCalculation.lineItems());

        Bill savedBill = billRepository.save(bill);

        log.info("Saved Bill ID: {} (isNew: {}) with {} details.", savedBill.getId(), isNewBill, savedBill.getDetails() != null ? savedBill.getDetails().size() : 0);

        // Create ledger entry for the bill
        try {
            ledgerService.createLedgerEntryForBill(savedBill);
        } catch (Exception e) {
            log.error("Failed to create ledger entry for bill ID {}: {}", savedBill.getId(), e.getMessage(), e);
            // Depending on policy, might want to throw exception here to rollback bill creation
            // or just log and continue.
        }

        sendNewBillNotification(savedBill, isNewBill);

        Bill finalBill = billRepository.findById(savedBill.getId())
                .orElseThrow(() -> new EntityNotFoundException("Failed to refetch " + (isNewBill ? "generated" : "updated") + " bill with ID: " + savedBill.getId()));

        log.debug("Final Bill Details count after refetch: {}", finalBill.getDetails() != null ? finalBill.getDetails().size() : "null");
        if (finalBill.getDetails() != null) {
            finalBill.getDetails().forEach(d -> log.trace("Line item detail: {}", d.getDescription()));
        }
        return finalBill;
    }

    /**
     * Next bill number in the society's configured format. The sequence is a locked per-society counter
     * (restarting each financial year when the format contains {FY}, each calendar year with {YYYY}),
     * so numbers never collide (replaces the old count-of-bills scheme, QA report D-06).
     */
    private String generateBillNumber(Unit unit, int year, int month, BillingProfile profile) {
        String society = unit.getBuilding().getHousingComplex().getId();
        LocalDate period = LocalDate.of(year, month, 1);
        String format = profile.getBillNumberFormat();
        String series = format.contains("{FY}") ? "BILL:" + BillNumberFormat.fyLabel(period, profile.getFyStartMonth())
                : format.contains("{YYYY}") ? "BILL:" + year : "BILL";
        long seq = sequenceService.next(society, series);
        return BillNumberFormat.format(format, profile.getBillNumberPrefix(), period, profile.getFyStartMonth(), unit.getNumber(), seq,
                profile.getBillNumberPadding());
    }

    private void populateBillEntity(Bill bill, Unit unit, int year, int month, BillingPeriodDetails periodDetails,
                                    ElectricityCalculationResult electricityResult, TaxCalculationResult taxResult,
                                    BillFinancials financials,
                                    BigDecimal currentTaxableTotalFromCalc, BigDecimal currentNonTaxableTotalFromCalc
    ) {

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
        bill.setRoundOff(financials.roundOff());

        bill.setTaxableAmountTotal(currentTaxableTotalFromCalc);
        bill.setNonTaxableAmountTotal(currentNonTaxableTotalFromCalc);
        bill.setCgstRate(taxResult.cgstRate());
        bill.setSgstRate(taxResult.sgstRate());
        bill.setCgstAmount(taxResult.cgstAmount());
        bill.setSgstAmount(taxResult.sgstAmount());
        bill.setTotalGstAmount(taxResult.totalGst());

        bill.setUsageKwh(electricityResult.usageKwh().compareTo(BigDecimal.ZERO) > 0 ? electricityResult.usageKwh() : null);
        bill.setBillingRatePerKwh(electricityResult.electricityConfig() != null ? electricityResult.electricityConfig().getRate() : null);
        bill.setStartReading(electricityResult.startReading());
        bill.setEndReading(electricityResult.endReading());

        bill.setGeneratedAt(LocalDateTime.now());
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
            log.warn("Unit {} appears to be vacant. Bill generation might fail if no resident is found.", unitId);
            throw new IllegalStateException("Cannot generate bill for vacant unit: " + unit.getNumber());
        }
        return unit;
    }

    private BillingPeriodDetails determineBillingPeriod(int year, int month, BillingProfile profile) {
        LocalDate billingPeriodStart = LocalDate.of(year, month, 1);
        LocalDate billingPeriodEnd = billingPeriodStart.withDayOfMonth(billingPeriodStart.lengthOfMonth());
        LocalDate previousPeriodEnd = billingPeriodStart.minusDays(1);
        // Bill date: when it is generated (default) or the 1st of the billed month (bills raised in advance).
        LocalDate billGenerationDate = profile.getBillDateRule() == BillingProfile.DateRule.FIRST_OF_PERIOD ? billingPeriodStart : LocalDate.now();
        LocalDate dueDate;
        if (profile.getDueRule() == BillingProfile.DueRule.DAY_OF_MONTH) {
            int day = Math.max(1, Math.min(28, profile.getDueDayOfMonth()));
            dueDate = billGenerationDate.withDayOfMonth(day);
            if (dueDate.isBefore(billGenerationDate)) dueDate = dueDate.plusMonths(1);
        } else {
            dueDate = billGenerationDate.plusDays(globalSettingsService.getGlobalSettings().getDefaultDueDaysOffset());
        }

        log.debug("Billing Period: Start={}, End={}, PrevPeriodEnd={}, BillDate={}, DueDate={}",
                billingPeriodStart, billingPeriodEnd, previousPeriodEnd, billGenerationDate, dueDate);
        return new BillingPeriodDetails(billingPeriodStart, billingPeriodEnd, previousPeriodEnd, billGenerationDate, dueDate);
    }

    /*private GlobalSettingsService.GlobalBillingSettings fetchGlobalSettings() {
        GlobalSettingsService.GlobalBillingSettings settings = globalSettingsService.getCurrentSettings();
        log.debug("Fetched Global Settings: GST Rate={}%, Late Fee={}%", settings.gstRate(), settings.lateFeePercentage());
        return settings;
    }*/
    private GlobalSettings fetchGlobalSettings() {
        GlobalSettings settings = globalSettingsService.getGlobalSettings();
        log.debug("Fetched Global Settings: GST Rate={}%, Late Fee={}%", settings.getGstRate(), settings.getLateFeePercentage());
        return settings;
    }

    private List<BillItemConfig> fetchApplicableBillConfigs(LocalDate billingDate, String complexId, String buildingType) {
        List<BillItemConfig> configs = billItemConfigRepository.findApplicableConfigs(billingDate, complexId, buildingType);
        if (configs.isEmpty()) {
            log.warn("No applicable billing configurations found for Complex ID: {}, Building Type: {}, Date: {}", complexId, buildingType, billingDate);
        }
        log.debug("Found {} applicable BillItemConfigs", configs.size());
        return configs;
    }

    private ElectricityCalculationResult calculateElectricityUsage(Unit unit, int billYear, int billMonth, List<BillItemConfig> applicableConfigs) {
        MeterReading startReadingEntity = null, endReadingEntity = null;
        BigDecimal usageKwh = BigDecimal.ZERO;
        BigDecimal electricityCharge = BigDecimal.ZERO;
        BillItemConfig electricityConfig = null;

        Optional<Meter> meterOpt = meterService.getMetersForUnit(unit.getId()).stream().findFirst();


        if (meterOpt.isPresent()) {
            Meter meter = meterOpt.get();
            log.debug("Found Meter ID: {} for Unit ID: {}", meter.getId(), unit.getId());

            LocalDate firstDayOfCurrentMonth = LocalDate.of(billYear, billMonth, 1);
            int lastDayOfCurrentMonthInt = firstDayOfCurrentMonth.lengthOfMonth();
            LocalDateTime currentPeriodEndDateTime = LocalDateTime.of(billYear, billMonth, lastDayOfCurrentMonthInt, 23, 59, 59);


            endReadingEntity = meterService.getReadingBeforeOrOnDate(meter.getId(), currentPeriodEndDateTime).orElse(null);

            LocalDateTime previousPeriodEndDateTime = LocalDate.of(billYear, billMonth, 1).minusDays(1).atTime(23,59,59);
            startReadingEntity = meterService.getReadingBeforeOrOnDate(meter.getId(), previousPeriodEndDateTime).orElse(null);

            log.debug("End Reading (for {}/{}): {}", billMonth, billYear,
                    endReadingEntity != null ? endReadingEntity.getId() + " (" + endReadingEntity.getReadingValue() + " on " + endReadingEntity.getReadingDate() + ")" : "None");
            log.debug("Start Reading (for prev to {}/{}): {}", billMonth, billYear,
                    startReadingEntity != null ? startReadingEntity.getId() + " (" + startReadingEntity.getReadingValue() + " on " + startReadingEntity.getReadingDate() + ")" : "None");


            if (startReadingEntity != null && endReadingEntity != null && endReadingEntity.getReadingValue().compareTo(startReadingEntity.getReadingValue()) >= 0) {
                usageKwh = endReadingEntity.getReadingValue().subtract(startReadingEntity.getReadingValue());
                log.debug("Calculated Usage: {} kWh", usageKwh);

                electricityConfig = applicableConfigs.stream()
                        .filter(cfg -> cfg.getCalculationBasis() == BillItemConfig.CalculationBasis.USAGE && "kWh".equalsIgnoreCase(cfg.getRateUnit()))
                        .findFirst().orElse(null);

                if (electricityConfig != null) {
                    // Use a telescopic (slab) tariff when the config has one; otherwise a flat rate.
                    if (slabTariffService.hasSlabs(electricityConfig.getId())) {
                        electricityCharge = slabTariffService.calculateCharge(electricityConfig.getId(), usageKwh)
                                .setScale(2, RoundingMode.HALF_UP);
                        log.debug("Electricity Charge (slab tariff): {}", electricityCharge);
                    } else {
                        electricityCharge = usageKwh.multiply(electricityConfig.getRate()).setScale(2, RoundingMode.HALF_UP);
                        log.debug("Electricity Charge calculated: {} (Rate: {})", electricityCharge, electricityConfig.getRate());
                    }
                } else {
                    log.warn("No 'kWh' based BillItemConfig found for electricity charge calculation.");
                }
            } else if (startReadingEntity != null && endReadingEntity != null) {
                log.warn("End reading {} is less than start reading {} for meter {}. Setting usage to 0.", endReadingEntity.getReadingValue(), startReadingEntity.getReadingValue(), meter.getId());
            } else {
                log.warn("Could not find sufficient start/end readings for meter {} for period {}/{}. Usage set to 0.", meter.getId(), billMonth, billYear);
            }
        } else {
            log.warn("No UNIT meter found for Unit ID: {}. Electricity usage cannot be calculated.", unit.getId());
        }
        return new ElectricityCalculationResult(startReadingEntity, endReadingEntity, usageKwh, electricityConfig, electricityCharge);
    }

    private CalculatedLineItems calculateLineItems(Unit unit, BigDecimal usageKwh, BigDecimal electricityCharge, BillItemConfig electricityConfig,
                                                  List<BillItemConfig> applicableConfigs, BillingProfile profile) {
        List<BillDetailsLineItem> lineItems = new ArrayList<>();
        BigDecimal currentTaxableTotal = BigDecimal.ZERO;
        BigDecimal currentNonTaxableTotal = BigDecimal.ZERO;
        BigDecimal unitArea = unit.getAreaSqFt() != null ? unit.getAreaSqFt() : BigDecimal.ZERO;

        // Occupancy decides heads such as non-occupancy charges (tenant-occupied units only).
        List<UnitResident> occupants = unitResidentRepository.findByUnitId(unit.getId());
        boolean tenantOccupied = occupants.stream().anyMatch(r -> r.getRelationshipType() == UnitResident.RelationshipType.TENANT);
        // Unit-specific amounts (parking slots, exemptions) configured under Finance → Unit charges.
        Map<String, UnitChargeOverride> overrides = new HashMap<>();
        for (UnitChargeOverride o : unitChargeOverrideRepository.findBySocietyIdAndUnitId(unit.getBuilding().getHousingComplex().getId(), unit.getId())) {
            overrides.put(o.getBillItemConfigId(), o);
        }
        Map<String, BigDecimal> totalsByConfig = new HashMap<>();
        List<BillItemConfig> percentHeads = new ArrayList<>();

        if (unit.getAreaSqFt() == null || unit.getAreaSqFt().compareTo(BigDecimal.ZERO) <= 0) {
            log.warn("Unit {} has invalid area: {}. Area-based charges might be zero.", unit.getNumber(), unit.getAreaSqFt());
        }

        for (BillItemConfig config : applicableConfigs) {
            BigDecimal quantity;
            BigDecimal itemTotal;

            boolean applies = switch (config.effectiveApplicability()) {
                case ALL -> true;
                case TENANT_OCCUPIED -> tenantOccupied;
                case OWNER_OCCUPIED -> !tenantOccupied;
            };
            UnitChargeOverride override = overrides.get(config.getId());
            if (!applies || (override != null && override.isExcluded())) {
                if (profile.isShowZeroLines()) lineItems.add(zeroLine(config));
                continue;
            }
            if (override != null && override.getAmount() != null) {
                BigDecimal amount = BillMath.round(override.getAmount(), profile.getLineRounding());
                totalsByConfig.put(config.getId(), amount);
                BillDetailsLineItem line = buildLine(config, BigDecimal.ONE, amount, profile);
                lineItems.add(line);
                if (line.isTaxable()) currentTaxableTotal = currentTaxableTotal.add(amount); else currentNonTaxableTotal = currentNonTaxableTotal.add(amount);
                continue;
            }

            switch (config.getCalculationBasis()) {
                case AREA:
                    quantity = unitArea;
                    // A rate stated per year (or quarter) is billed pro-rata each month.
                    itemTotal = BillMath.round(BillMath.monthlyAmount(config.getRate(), quantity, config.effectiveRatePeriod()), profile.getLineRounding());
                    break;
                case FIXED_AMOUNT:
                    quantity = BigDecimal.ONE;
                    itemTotal = BillMath.round(BillMath.monthlyAmount(config.getRate(), quantity, config.effectiveRatePeriod()), profile.getLineRounding());
                    break;
                case PERCENT_OF_HEAD:
                    percentHeads.add(config); // needs the base head's amount: second pass below
                    continue;
                case COMPLEX_WEIGHTED_CAPACITY:
                    quantity = complexBillingService.calculateElectricityReimbursementRate(config.getHousingComplex().getId(),LocalDateTime.now());
                    //quantity = BigDecimal.ONE;
                    itemTotal = config.getRate().setScale(2, RoundingMode.HALF_UP);
                    break;
                case USAGE:
                    if (config.equals(electricityConfig) && usageKwh.compareTo(BigDecimal.ZERO) > 0) {
                        quantity = usageKwh;
                        itemTotal = electricityCharge;
                    } else {
                        log.trace("Skipping usage item '{}' as it's not the matched electricity config or usage is zero.", config.getDescription());
                        continue;
                    }
                    break;
                default:
                    log.warn("Unknown calculation basis: {} for config ID: {}", config.getCalculationBasis(), config.getId());
                    continue;
            }

            BillDetailsLineItem line = buildLine(config, quantity, itemTotal, profile);
            totalsByConfig.put(config.getId(), itemTotal);
            if (line.isTaxable()) {
                currentTaxableTotal = currentTaxableTotal.add(itemTotal);
            } else {
                currentNonTaxableTotal = currentNonTaxableTotal.add(itemTotal);
            }
            lineItems.add(line);
            log.trace("Line Item ({}): '{}', Rate={}, Qty={}, ItemTotal={}, Taxable={}, SAC={}",
                    config.getCalculationBasis(), config.getDescription(), config.getRate(), quantity, itemTotal, config.isTaxable(), config.getSacCode());
        }

        // Second pass: heads charged as a percentage of another head on the same bill
        // (e.g. non-occupancy charges = 10% of service charges).
        for (BillItemConfig config : percentHeads) {
            BigDecimal base = totalsByConfig.getOrDefault(config.getBaseConfigId(), BigDecimal.ZERO);
            BigDecimal itemTotal = BillMath.round(BillMath.percentOf(base, config.getRate()), profile.getLineRounding());
            if (itemTotal.signum() == 0 && !profile.isShowZeroLines()) continue;
            BillDetailsLineItem line = buildLine(config, base, itemTotal, profile);
            totalsByConfig.put(config.getId(), itemTotal);
            if (line.isTaxable()) currentTaxableTotal = currentTaxableTotal.add(itemTotal); else currentNonTaxableTotal = currentNonTaxableTotal.add(itemTotal);
            lineItems.add(line);
        }
        lineItems.sort(Comparator.comparing(l -> l.getDisplayOrder() == null ? Integer.MAX_VALUE : l.getDisplayOrder()));
        log.debug("Calculated Line Items: Count={}, TaxableTotal={}, NonTaxableTotal={}", lineItems.size(), currentTaxableTotal, currentNonTaxableTotal);
        return new CalculatedLineItems(lineItems, currentTaxableTotal, currentNonTaxableTotal);
    }

    /** A bill line; without GST registration every line is non-taxable. */
    private BillDetailsLineItem buildLine(BillItemConfig config, BigDecimal quantity, BigDecimal itemTotal, BillingProfile profile) {
        boolean taxable = config.isTaxable() && profile.isGstApplicable();
        BillDetailsLineItem line = new BillDetailsLineItem();
        line.setBillItemConfig(config);
        line.setDescription(config.getDescription());
        line.setRate(config.getRate());
        line.setRateUnit(config.getRateUnit());
        line.setQuantity(quantity);
        line.setCalculationBasis(config.getCalculationBasis());
        line.setTaxable(taxable);
        line.setDisplayOrder(config.getDisplayOrder());
        line.setSacCode(config.getSacCode());
        line.setTaxableAmount(taxable ? itemTotal : BigDecimal.ZERO);
        line.setNonTaxableAmount(taxable ? BigDecimal.ZERO : itemTotal);
        line.setTotal(itemTotal);
        return line;
    }

    /** A zero line for a head that does not apply to this unit (printed when the profile lists every head). */
    private BillDetailsLineItem zeroLine(BillItemConfig config) {
        BillDetailsLineItem line = new BillDetailsLineItem();
        line.setBillItemConfig(config);
        line.setDescription(config.getDescription());
        line.setRate(config.getRate());
        line.setRateUnit(config.getRateUnit());
        line.setQuantity(BigDecimal.ZERO);
        line.setCalculationBasis(config.getCalculationBasis());
        line.setTaxable(false);
        line.setDisplayOrder(config.getDisplayOrder());
        line.setSacCode(config.getSacCode());
        line.setTaxableAmount(BigDecimal.ZERO);
        line.setNonTaxableAmount(BigDecimal.ZERO);
        line.setTotal(BigDecimal.ZERO.setScale(2));
        return line;
    }

    private TaxCalculationResult calculateTaxes(BigDecimal currentTaxableTotal, BigDecimal globalGstRate) {
        BigDecimal gstRateDecimal = globalGstRate.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
        BigDecimal totalGst = currentTaxableTotal.multiply(gstRateDecimal).setScale(2, RoundingMode.HALF_UP);
        BigDecimal cgstAmount = totalGst.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
        BigDecimal sgstAmount = totalGst.subtract(cgstAmount);
        BigDecimal cgstRate = globalGstRate.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
        BigDecimal sgstRate = globalGstRate.subtract(cgstRate);

        log.debug("Calculated Taxes: GlobalGST Rate={}, TotalGST={}, CGST={}, SGST={}", globalGstRate, totalGst, cgstAmount, sgstAmount);
        return new TaxCalculationResult(totalGst, cgstAmount, sgstAmount, cgstRate, sgstRate);
    }

    private BillFinancials calculateFinancialSummary(
            String unitId,
            LocalDate previousPeriodEnd,
            BigDecimal currentTaxableTotal,
            BigDecimal currentNonTaxableTotal,
            BigDecimal totalGst,
            BillingProfile profile,
            LocalDate billDate
    ) {
        BigDecimal previousDues = BigDecimal.ZERO;
        BigDecimal credits = BigDecimal.ZERO;
        BigDecimal delayedPaymentCharges = BigDecimal.ZERO;

        List<Bill> previousBills = billRepository.findByUnitIdOrderByBillYearDescBillMonthDesc(unitId);
        Optional<Bill> lastBillOpt = previousBills.stream()
                .filter(b -> {
                    LocalDate billEndDate = b.getBillPeriodEnd();
                    return billEndDate != null && (billEndDate.isBefore(previousPeriodEnd) || billEndDate.isEqual(previousPeriodEnd));
                })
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
                // Interest starts after the previous bill's due date plus the grace period, as of this bill's date.
                LocalDate interestFrom = lastBill.getDueDate().plusDays(Math.max(0, profile.getInterestGraceDays()));
                if (interestFrom.isBefore(billDate) && lastBill.getStatus() != Bill.BillStatus.PAID) {
                    GlobalSettings settings = globalSettingsService.getGlobalSettings();
                    delayedPaymentCharges = BillMath.interest(profile.getInterestMethod(), previousDues, profile.getInterestRateAnnual(),
                            BigDecimal.valueOf(settings.getLateFeePercentage()), profile.getInterestFixedAmount(),
                            ChronoUnit.DAYS.between(interestFrom, billDate), profile.getInterestRounding());
                }
            } else if (outstandingFromLastBill.compareTo(BigDecimal.ZERO) < 0) {
                credits = outstandingFromLastBill.abs();
            }
        }

        BigDecimal balanceCf = previousDues.subtract(credits);
        BigDecimal currentBillTotal = currentTaxableTotal.add(currentNonTaxableTotal).add(totalGst);
        BigDecimal unrounded = balanceCf.add(delayedPaymentCharges).add(currentBillTotal).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalAmountDue = BillMath.round(unrounded, profile.getTotalRounding());
        BigDecimal roundOff = totalAmountDue.subtract(unrounded);
        log.debug("Financial Summary: PrevDues={}, Credits={}, BalanceCF={}, Delayed={}, CurrentCharges={}, RoundOff={}, TotalDue={}",
                previousDues, credits, balanceCf, delayedPaymentCharges, currentBillTotal, roundOff, totalAmountDue);
        return new BillFinancials(previousDues, credits, balanceCf, delayedPaymentCharges, currentBillTotal, totalAmountDue, roundOff);
    }

    private void sendNewBillNotification(Bill bill, boolean isNewBill) {
        if (bill.getUnit() == null) {
            log.warn("Cannot send bill notification: Bill {} has no associated unit.", bill.getId());
            return;
        }

        List<UnitResident> residents = unitResidentRepository.findByUnitId(bill.getUnit().getId());
        if (residents.isEmpty()) {
            log.warn("No residents found for unit {} (Bill ID: {}). Cannot send bill notification.", bill.getUnit().getId(), bill.getId());
            return;
        }

        for (UnitResident unitResident : residents) {
            User residentUser = unitResident.getUser();
            if (residentUser.getStatus() != User.Status.ACTIVE) {
                log.debug("Skipping bill notification for inactive user {} (Bill ID: {}).", residentUser.getEmail(), bill.getId());
                continue;
            }

            String title = isNewBill ? "New Bill Generated" : "Bill Updated";
            String messageAction = isNewBill ? "generated" : "updated";
            String message = String.format(
                    "Hi %s, your bill #%s for the period %s %d has been %s. Amount due: %.2f. Due Date: %s.",
                    residentUser.getName(),
                    bill.getBillNumber(),
                    Month.of(bill.getBillMonth()).getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                    bill.getBillYear(),
                    messageAction,
                    bill.getAmountDue(),
                    bill.getDueDate().format(DateTimeFormatter.ofPattern("MMM dd, yyyy"))
            );

            CreateNotificationRequestDto notificationDto = new CreateNotificationRequestDto();
            notificationDto.setTitle(title);
            notificationDto.setMessage(message);
            notificationDto.setTargetType(Notification.TargetType.USER);
            notificationDto.setTargetUserId(residentUser.getId());

            try {
                //notificationService.sendNotification(notificationDto, SYSTEM_SENDER_EMAIL);
                log.info("Sent '{}' notification for Bill ID {} to User {}.", title, bill.getId(), residentUser.getEmail());
            } catch (Exception e) {
                log.error("Error sending '{}' notification for Bill ID {} to User {}: {}", title, bill.getId(), residentUser.getEmail(), e.getMessage(), e);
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
        List<Bill> allBillsForUserUnits = new ArrayList<>();
        for (String unitId : unitIds) {
            allBillsForUserUnits.addAll(billRepository.findByUnitIdOrderByBillYearDescBillMonthDesc(unitId));
        }
        allBillsForUserUnits.sort(Comparator.comparing(Bill::getBillYear).reversed()
                .thenComparing(Bill::getBillMonth).reversed()
                .thenComparing(Bill::getBillDate).reversed());
        return allBillsForUserUnits;
    }

    @Transactional(readOnly = true)
    public List<UnitBillingStatusDto> getEligibleUnitsForBilling(String complexId, String buildingId, String unitId, int year, int month) {
        log.info("Fetching eligible units for billing: Complex={}, Building={}, Unit={}, Period={}/{}", complexId, buildingId, unitId, month, year);
        List<Unit> targetUnits = new ArrayList<>();

        if (unitId != null && !unitId.isEmpty()) {
            unitRepository.findById(unitId).ifPresent(u -> {
                log.debug("Found single unit by ID: {}", u.getId());
                targetUnits.add(u);
            });
        } else if (buildingId != null && !buildingId.isEmpty()) {
            List<Unit> unitsInBuilding = unitRepository.findByBuildingId(buildingId);
            log.debug("Found {} units in building ID: {}", unitsInBuilding.size(), buildingId);
            targetUnits.addAll(unitsInBuilding);
        } else if (complexId != null && !complexId.isEmpty()) {
            HousingComplex complex = housingComplexRepository.findById(complexId)
                    .orElseThrow(() -> new EntityNotFoundException("Complex not found: " + complexId));
            log.debug("Found complex ID: {}. Fetching its buildings...", complex.getId());
            complex.getBuildings().forEach(b -> {
                log.debug("Processing building ID: {} in complex {}. It has {} units.", b.getId(), complex.getId(), b.getUnits() != null ? b.getUnits().size() : 0);
                if (b.getUnits() != null) {
                    targetUnits.addAll(b.getUnits());
                }
            });
            log.debug("Total units collected from complex {}: {}", complex.getId(), targetUnits.size());
        } else {
            log.warn("No specific scope (unit, building, or complex) provided for fetching eligible units.");
            return Collections.emptyList();
        }

        if (targetUnits.isEmpty()) {
            log.info("No units found for the given scope.");
            return Collections.emptyList();
        }

        List<UnitBillingStatusDto> results = new ArrayList<>();
        for (Unit unit : targetUnits) {
            try {
                log.debug("Processing unit ID: {} Number: {} for eligibility.", unit.getId(), unit.getNumber());
                Optional<Bill> existingBill = billRepository.findByUnitIdAndBillYearAndBillMonth(unit.getId(), year, month);

                String primaryResidentName = "Vacant";
                if (unit.getUnitResidents() != null && !unit.getUnitResidents().isEmpty()) {
                    primaryResidentName = unit.getUnitResidents().stream()
                            .filter(ur -> ur.getRelationshipType() == UnitResident.RelationshipType.OWNER)
                            .findFirst()
                            .map(ur -> ur.getUser().getName())
                            .orElseGet(() -> unit.getUnitResidents().get(0).getUser().getName());
                } else {
                    log.warn("Unit {} has no residents assigned.", unit.getId());
                }
                log.debug("Primary resident for unit {}: {}", unit.getId(), primaryResidentName);


                UnitBillingStatusDto statusDto = new UnitBillingStatusDto(
                        unit.getId(),
                        unit.getNumber(),
                        primaryResidentName,
                        unit.getBuilding() != null ? unit.getBuilding().getName() : "N/A Building",
                        unit.getBuilding() != null && unit.getBuilding().getHousingComplex() != null ? unit.getBuilding().getHousingComplex().getName() : "N/A Complex",
                        existingBill.isPresent() ? UnitBillingStatusDto.BillStatus.valueOf(existingBill.get().getStatus().name()) : UnitBillingStatusDto.BillStatus.NOT_GENERATED,
                        existingBill.map(Bill::getId).orElse(null),
                        unit.getAreaSqFt()
                );
                results.add(statusDto);
            } catch (Exception e) {
                log.error("Error processing eligibility for unit ID: {}. Error: {}", unit.getId(), e.getMessage(), e);
            }
        }
        log.info("Found {} eligible units for billing for period {}/{}.", results.size(), month, year);
        return results;
    }
    @Autowired
    private HousingComplexRepository housingComplexRepository;


}
