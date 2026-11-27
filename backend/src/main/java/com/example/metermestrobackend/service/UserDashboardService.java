package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.UserDashboardDto;
import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.*;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;


@Service
public class UserDashboardService {

    private static final Logger log = LoggerFactory.getLogger(UserDashboardService.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UnitResidentRepository unitResidentRepository;

    @Autowired
    private MeterRepository meterRepository;

    @Autowired
    private MeterReadingRepository meterReadingRepository;

    @Autowired
    private BillRepository billRepository;

    @Transactional(readOnly = true)
    public UserDashboardDto getDashboardData(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + userEmail));

        // Find the primary unit for the user (assuming one for now)
        UnitResident unitResident = unitResidentRepository.findFirstByUserId(user.getId())
                .orElse(null);

        if (unitResident == null || unitResident.getUnit() == null) {
            log.warn("User {} is not associated with any unit.", userEmail);
            return new UserDashboardDto(); // Return empty DTO or handle as needed
        }

        Unit unit = unitResident.getUnit();
        UserDashboardDto dto = new UserDashboardDto();
        dto.setUnitId(unit.getId());
        dto.setUnitNumber(unit.getNumber());
        if (unit.getBuilding() != null) {
            dto.setBuildingName(unit.getBuilding().getName());
            if (unit.getBuilding().getHousingComplex() != null) {
                dto.setComplexName(unit.getBuilding().getHousingComplex().getName());
            }
        }


        // Get latest meter reading for the unit's meter
        Optional<Meter> unitMeterOpt = meterRepository.findByUnitIdAndType(unit.getId(), Meter.MeterType.UNIT);
        if (unitMeterOpt.isPresent()) {
            Meter unitMeter = unitMeterOpt.get();
            Optional<MeterReading> latestReadingOpt = meterReadingRepository.findFirstByMeterIdOrderByReadingDateDesc(unitMeter.getId());
            if (latestReadingOpt.isPresent()) {
                MeterReading latestReading = latestReadingOpt.get();
                dto.setCurrentReadingValue(latestReading.getReadingValue());
                dto.setCurrentReadingDate(latestReading.getReadingDate());
            }

            // Calculate last month's usage
            YearMonth lastMonth = YearMonth.now().minusMonths(1);
            List<MeterReading> lastMonthReadings = meterReadingRepository.findByMeterIdAndReadingYearAndReadingMonthOrderByReadingDateDesc(
                    unitMeter.getId(), lastMonth.getYear(), lastMonth.getMonthValue());

            YearMonth monthBeforeLast = YearMonth.now().minusMonths(2);
            List<MeterReading> monthBeforeLastReadings = meterReadingRepository.findByMeterIdAndReadingYearAndReadingMonthOrderByReadingDateDesc(
                    unitMeter.getId(), monthBeforeLast.getYear(), monthBeforeLast.getMonthValue());

            if (!lastMonthReadings.isEmpty() && !monthBeforeLastReadings.isEmpty()) {
                MeterReading lastMonthEndReading = lastMonthReadings.get(0); // Assuming latest of last month
                MeterReading lastMonthStartReading = monthBeforeLastReadings.get(0); // Assuming latest of month before last

                if (lastMonthEndReading.getReadingValue().compareTo(lastMonthStartReading.getReadingValue()) >= 0) {
                    dto.setLastMonthUsageKwh(lastMonthEndReading.getReadingValue().subtract(lastMonthStartReading.getReadingValue()));
                }
            }
        }


        // Get current bill details
        List<Bill> userBills = billRepository.findByUnitIdOrderByBillYearDescBillMonthDesc(unit.getId());
        if (!userBills.isEmpty()) {
            Bill latestBill = userBills.stream()
                    .max(Comparator.comparing(Bill::getBillDate)) // Get the absolute latest bill by date
                    .orElse(userBills.get(0)); // Fallback to most recent by period if dates are same

            dto.setCurrentBillId(latestBill.getId());
            dto.setCurrentBillAmountDue(latestBill.getAmountDue());
            dto.setCurrentBillDueDate(latestBill.getDueDate());
            dto.setCurrentBillStatus(latestBill.getStatus().name()); // Convert enum to string
        }

        log.info("User dashboard data prepared for {}: {}", userEmail, dto);
        return dto;
    }
}
