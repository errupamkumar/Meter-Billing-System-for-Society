package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.*;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class) // Use Mockito extension for JUnit 5
class BillingServiceTest {

    @Mock
    private BillRepository billRepository;
    @Mock
    private BillDetailsLineItemRepository billDetailsLineItemRepository;
    @Mock
    private BillItemConfigRepository billItemConfigRepository;
    @Mock
    private UnitRepository unitRepository;
    @Mock
    private MeterService meterService; // Mock the dependent service
    @Mock
    private UnitResidentRepository unitResidentRepository;
    @Mock
    private GlobalSettingsService globalSettingsService; // Mock the dependent service

    @InjectMocks // Inject mocks into BillingService
    private BillingService billingService;

    private Unit testUnit;
    private Building testBuilding;
    private HousingComplex testComplex;
    private RealEstateCompany testCompany;
    private User testResident;
    private UnitResident testUnitResident;
    private Meter testMeter;
    private BillItemConfig fixedConfig;
    private BillItemConfig areaConfig;
    private BillItemConfig usageConfig;
    private MeterReading startReading;
    private MeterReading endReading;
    private GlobalSettingsService.GlobalBillingSettings globalSettings;


    @BeforeEach
    void setUp() {
        // Setup common mock data before each test
        testCompany = new RealEstateCompany();
        testCompany.setId("comp1");
        testCompany.setName("Test Corp");
        testCompany.setSac("995419");
        testCompany.setGstin("20GSTIN123");

        testComplex = new HousingComplex();
        testComplex.setId("complex1");
        testComplex.setName("Test Complex");
        testComplex.setRealEstateCompany(testCompany);
        testComplex.setState("Test State");
        testComplex.setStateCode("TS");

        testBuilding = new Building();
        testBuilding.setId("building1");
        testBuilding.setName("Test Building");
        testBuilding.setHousingComplex(testComplex);
        testBuilding.setType("Flats");

        testUnit = new Unit();
        testUnit.setId("unit1");
        testUnit.setNumber("101");
        testUnit.setBuilding(testBuilding);
        testUnit.setAreaSqFt(new BigDecimal("1000.00"));

        testResident = new User();
        testResident.setId("user1");
        testResident.setName("Test Resident");
        testResident.setRole(User.Role.RESIDENT);
        testResident.setStatus(User.Status.ACTIVE);

        testUnitResident = new UnitResident();
        testUnitResident.setUnit(testUnit);
        testUnitResident.setUser(testResident);
        testUnitResident.setRelationshipType(UnitResident.RelationshipType.OWNER);

        testMeter = new Meter();
        testMeter.setId("meter1");
        testMeter.setType(Meter.MeterType.UNIT);
        testMeter.setUnit(testUnit);
        testMeter.setLocationDescription("Unit 101 Meter");

        fixedConfig = new BillItemConfig();
        fixedConfig.setId("cfg1");
        fixedConfig.setDescription("Fixed Maintenance");
        fixedConfig.setRate(new BigDecimal("500.00"));
        fixedConfig.setRateUnit("fixed");
        fixedConfig.setCalculationBasis(BillItemConfig.CalculationBasis.FIXED_AMOUNT);
        fixedConfig.setTaxable(true);
        fixedConfig.setValidFrom(LocalDate.of(2024, 1, 1));
        fixedConfig.setDisplayOrder(10);
        fixedConfig.setSacCode("995419");


        areaConfig = new BillItemConfig();
        areaConfig.setId("cfg2");
        areaConfig.setDescription("Area Based Charge");
        areaConfig.setRate(new BigDecimal("1.50"));
        areaConfig.setRateUnit("sq.ft.");
        areaConfig.setCalculationBasis(BillItemConfig.CalculationBasis.AREA);
        areaConfig.setTaxable(true);
        areaConfig.setValidFrom(LocalDate.of(2024, 1, 1));
        areaConfig.setDisplayOrder(20);


        usageConfig = new BillItemConfig();
        usageConfig.setId("cfg3");
        usageConfig.setDescription("Electricity Usage");
        usageConfig.setRate(new BigDecimal("5.00"));
        usageConfig.setRateUnit("kWh");
        usageConfig.setCalculationBasis(BillItemConfig.CalculationBasis.USAGE);
        usageConfig.setTaxable(true);
        usageConfig.setValidFrom(LocalDate.of(2024, 1, 1));
        usageConfig.setDisplayOrder(30);


        startReading = new MeterReading();
        startReading.setId("read1");
        startReading.setMeter(testMeter);
        startReading.setReadingValue(new BigDecimal("1000.00"));
        startReading.setReadingDate(LocalDateTime.of(2024, 6, 30, 10, 0));

        endReading = new MeterReading();
        endReading.setId("read2");
        endReading.setMeter(testMeter);
        endReading.setReadingValue(new BigDecimal("1150.00"));
        endReading.setReadingDate(LocalDateTime.of(2024, 7, 31, 10, 0));

        globalSettings = new GlobalSettingsService.GlobalBillingSettings(new BigDecimal("18.00"), new BigDecimal("5.00"));

         // Mock the bill save operation to return the input bill with an ID
        when(billRepository.save(any(Bill.class))).thenAnswer(invocation -> {
             Bill billToSave = invocation.getArgument(0);
             if (billToSave.getId() == null) {
                 billToSave.setId("generated-bill-id-" + System.nanoTime()); // Assign a dummy ID
             }
             return billToSave;
         });

         // Mock findById to return the saved bill when refetching
         when(billRepository.findById(startsWith("generated-bill-id-"))).thenAnswer(invocation -> {
             String id = invocation.getArgument(0);
              // Reconstruct a simplified Bill object for the test, or use the actual saved object if possible
              Bill savedBill = new Bill(); // This might need more setup depending on what the test asserts
              savedBill.setId(id);
              savedBill.setUnit(testUnit);
              // Set other essential fields if needed by assertions
              return Optional.of(savedBill);
          });
    }

    @Test
    void generateBillForUnit_Success() {
        // Arrange
        int year = 2024;
        int month = 7;
        LocalDate billingPeriodStart = LocalDate.of(year, month, 1);
        LocalDate previousPeriodEnd = billingPeriodStart.minusMonths(1).withDayOfMonth(billingPeriodStart.minusMonths(1).lengthOfMonth());
        LocalDate billingPeriodEnd = billingPeriodStart.withDayOfMonth(billingPeriodStart.lengthOfMonth());


        when(unitRepository.findById("unit1")).thenReturn(Optional.of(testUnit));
        when(unitResidentRepository.findByUnitId("unit1")).thenReturn(List.of(testUnitResident));
        when(globalSettingsService.getCurrentSettings()).thenReturn(globalSettings);
        when(billItemConfigRepository.findApplicableConfigs(any(LocalDate.class), eq("complex1"), eq("Flats")))
                .thenReturn(List.of(fixedConfig, areaConfig, usageConfig));

        when(meterService.getMetersForUnit("unit1")).thenReturn(List.of(testMeter));
        when(meterService.getReadingBeforeOrOnDate(eq("meter1"), eq(billingPeriodEnd.atTime(23, 59, 59))))
                .thenReturn(Optional.of(endReading));
        when(meterService.getReadingBeforeOrOnDate(eq("meter1"), eq(previousPeriodEnd.atTime(23, 59, 59))))
                .thenReturn(Optional.of(startReading));

        // Act
        Bill generatedBill = billingService.generateBillForUnit("unit1", year, month);

        // Assert
        assertNotNull(generatedBill);
        assertNotNull(generatedBill.getId()); // Ensure ID was assigned
        assertEquals(testUnit, generatedBill.getUnit());
        assertEquals(year, generatedBill.getBillYear());
        assertEquals(month, generatedBill.getBillMonth());
        assertEquals(Bill.BillStatus.GENERATED, generatedBill.getStatus());

        // Verify interactions
        verify(unitRepository).findById("unit1");
        verify(unitResidentRepository).findByUnitId("unit1");
        verify(globalSettingsService).getCurrentSettings();
        verify(billItemConfigRepository).findApplicableConfigs(any(LocalDate.class), eq("complex1"), eq("Flats"));
        verify(meterService).getMetersForUnit("unit1");
        verify(meterService, times(2)).getReadingBeforeOrOnDate(eq("meter1"), any(LocalDateTime.class));
        verify(billRepository).save(any(Bill.class));
        verify(billDetailsLineItemRepository).saveAll(anyList());
        verify(billRepository).findById(generatedBill.getId()); // Verify refetch

        // Add more detailed assertions about calculations (totals, taxes, line items)
        // Example:
         // BigDecimal expectedUsage = endReading.getReadingValue().subtract(startReading.getReadingValue());
         // assertEquals(0, expectedUsage.compareTo(generatedBill.getUsageKwh()));

         // BigDecimal expectedAreaCharge = areaConfig.getRate().multiply(testUnit.getAreaSqFt()).setScale(2, RoundingMode.HALF_UP);
         // BigDecimal expectedFixedCharge = fixedConfig.getRate().setScale(2, RoundingMode.HALF_UP);
         // BigDecimal expectedUsageCharge = usageConfig.getRate().multiply(expectedUsage).setScale(2, RoundingMode.HALF_UP);
         // BigDecimal expectedTaxableTotal = expectedAreaCharge.add(expectedFixedCharge).add(expectedUsageCharge);
         // BigDecimal expectedGst = expectedTaxableTotal.multiply(new BigDecimal("0.18")).setScale(2, RoundingMode.HALF_UP);
         // BigDecimal expectedCurrentCharges = expectedTaxableTotal.add(expectedGst);
         // assertEquals(0, expectedCurrentCharges.compareTo(generatedBill.getCurrentCharges()));
    }

    @Test
    void generateBillForUnit_UnitNotFound() {
        // Arrange
        when(unitRepository.findById("unknown-unit")).thenReturn(Optional.empty());

        // Act & Assert
        EntityNotFoundException exception = assertThrows(EntityNotFoundException.class, () -> {
            billingService.generateBillForUnit("unknown-unit", 2024, 7);
        });
        assertEquals("Unit not found with ID: unknown-unit", exception.getMessage());
        verify(billRepository, never()).save(any());
    }

     @Test
    void generateBillForUnit_NoApplicableConfigs() {
        // Arrange
         int year = 2024;
         int month = 7;
        when(unitRepository.findById("unit1")).thenReturn(Optional.of(testUnit));
        when(unitResidentRepository.findByUnitId("unit1")).thenReturn(List.of(testUnitResident));
        when(globalSettingsService.getCurrentSettings()).thenReturn(globalSettings);
         // Return empty list for configs
        when(billItemConfigRepository.findApplicableConfigs(any(LocalDate.class), eq("complex1"), eq("Flats")))
                .thenReturn(new ArrayList<>());

        // Act & Assert
        RuntimeException exception = assertThrows(RuntimeException.class, () -> {
            billingService.generateBillForUnit("unit1", year, month);
        });
        assertEquals("No applicable billing configurations found for the selected criteria and period.", exception.getMessage());
        verify(billRepository, never()).save(any());
    }

     @Test
    void generateBillForUnit_VacantUnit() {
        // Arrange
         int year = 2024;
         int month = 7;
        when(unitRepository.findById("unit1")).thenReturn(Optional.of(testUnit));
        // Return empty list for residents
        when(unitResidentRepository.findByUnitId("unit1")).thenReturn(new ArrayList<>());

        // Act & Assert
        IllegalStateException exception = assertThrows(IllegalStateException.class, () -> {
            billingService.generateBillForUnit("unit1", year, month);
        });
        assertEquals("Cannot generate bill for vacant unit: 101", exception.getMessage());
        verify(billRepository, never()).save(any());
    }

      @Test
    void generateBillForUnit_MissingMeterReadings() {
        // Arrange
        int year = 2024;
        int month = 7;
        LocalDate billingPeriodStart = LocalDate.of(year, month, 1);
        LocalDate previousPeriodEnd = billingPeriodStart.minusMonths(1).withDayOfMonth(billingPeriodStart.minusMonths(1).lengthOfMonth());
        LocalDate billingPeriodEnd = billingPeriodStart.withDayOfMonth(billingPeriodStart.lengthOfMonth());

        when(unitRepository.findById("unit1")).thenReturn(Optional.of(testUnit));
        when(unitResidentRepository.findByUnitId("unit1")).thenReturn(List.of(testUnitResident));
        when(globalSettingsService.getCurrentSettings()).thenReturn(globalSettings);
        when(billItemConfigRepository.findApplicableConfigs(any(LocalDate.class), eq("complex1"), eq("Flats")))
                .thenReturn(List.of(fixedConfig, areaConfig, usageConfig)); // Include usage config

        when(meterService.getMetersForUnit("unit1")).thenReturn(List.of(testMeter));
        // Simulate missing readings
        when(meterService.getReadingBeforeOrOnDate(eq("meter1"), eq(billingPeriodEnd.atTime(23, 59, 59))))
                .thenReturn(Optional.empty());
        when(meterService.getReadingBeforeOrOnDate(eq("meter1"), eq(previousPeriodEnd.atTime(23, 59, 59))))
                .thenReturn(Optional.empty());

        // Act
        Bill generatedBill = billingService.generateBillForUnit("unit1", year, month);

        // Assert
        assertNotNull(generatedBill);
        assertNull(generatedBill.getUsageKwh()); // Usage should be null or zero if readings are missing
        assertNull(generatedBill.getStartReading());
        assertNull(generatedBill.getEndReading());

        // Verify the line item for usage was likely skipped or has zero amount
         boolean usageLineItemPresent = generatedBill.getDetails().stream()
                 .anyMatch(line -> line.getBillItemConfig().getId().equals(usageConfig.getId()));
         // This might depend on implementation - did it add a line with 0 usage or skip it?
         // assertFalse(usageLineItemPresent, "Usage line item should not be present if readings are missing");
         // OR
         // assertTrue(usageLineItemPresent, "Usage line item should be present");
         // generatedBill.getDetails().stream()
         //      .filter(line -> line.getBillItemConfig().getId().equals(usageConfig.getId()))
         //      .forEach(line -> assertEquals(0, BigDecimal.ZERO.compareTo(line.getTotal())));


        verify(billRepository).save(any(Bill.class));
        verify(billDetailsLineItemRepository).saveAll(anyList());
    }


    // Add more tests:
    // - Different combinations of BillItemConfigs (taxable/non-taxable, different bases)
    // - Scenario with no meter found for the unit
    // - Scenario where previous dues/credits are involved (need to mock fetching these)
    // - Edge cases for dates (e.g., February leap year)
}
