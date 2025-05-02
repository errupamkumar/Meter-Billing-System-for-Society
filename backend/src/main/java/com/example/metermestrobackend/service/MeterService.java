package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.Meter;
import com.example.metermestrobackend.model.MeterReading;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.MeterReadingRepository;
import com.example.metermestrobackend.repository.MeterRepository;
import com.example.metermestrobackend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class MeterService {

    @Autowired
    private MeterRepository meterRepository;

    @Autowired
    private MeterReadingRepository meterReadingRepository;

    @Autowired
    private UserRepository userRepository; // To fetch the user entering the reading

    public List<Meter> getAllMeters() {
        return meterRepository.findAll();
    }

    public Optional<Meter> getMeterById(String meterId) {
        return meterRepository.findById(meterId);
    }

    public List<Meter> getMetersByType(Meter.MeterType type) {
        return meterRepository.findByType(type);
    }

    public List<Meter> getMetersByLocationDescription(String description) {
        return meterRepository.findByLocationDescriptionContainingIgnoreCase(description);
    }

    public List<Meter> getMetersForUnit(String unitId) {
        return meterRepository.findByUnitIdAndType(unitId, Meter.MeterType.UNIT).stream().toList();
    }

    public List<Meter> getCommonMetersForBuilding(String buildingId) {
        return meterRepository.findByBuildingIdAndType(buildingId, Meter.MeterType.BUILDING_COMMON);
    }

     public List<Meter> getCommonMetersForComplex(String complexId) {
        return meterRepository.findByComplexIdAndType(complexId, Meter.MeterType.COMPLEX_COMMON);
    }

    @Transactional
    public MeterReading saveMeterReading(String meterId, BigDecimal readingValue, LocalDateTime readingDate, String notes, String enteredByEmail) {
        Meter meter = meterRepository.findById(meterId)
                .orElseThrow(() -> new EntityNotFoundException("Meter not found with ID: " + meterId));

        User enteredByUser = userRepository.findByEmail(enteredByEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + enteredByEmail));

        Optional<MeterReading> lastReadingOpt = meterReadingRepository.findFirstByMeterIdOrderByReadingDateDesc(meterId);

        boolean flagged = false;
        if (lastReadingOpt.isPresent()) {
            if (readingValue.compareTo(lastReadingOpt.get().getReadingValue()) < 0) {
                flagged = true;
                // Log warning or handle specific logic for lower readings
                 System.out.printf("Warning: New reading %s for meter %s is lower than previous reading %s%n",
                                  readingValue, meterId, lastReadingOpt.get().getReadingValue());
            }
        }

        MeterReading newReading = new MeterReading();
        newReading.setMeter(meter);
        newReading.setReadingValue(readingValue);
        newReading.setReadingDate(readingDate);
        newReading.setNotes(notes);
        newReading.setEnteredByUser(enteredByUser);
        newReading.setFlagged(flagged);

        // Update meter's last reading info
        meter.setLastReading(readingValue);
        meter.setLastReadingDate(readingDate);
        meterRepository.save(meter);

        return meterReadingRepository.save(newReading);
    }

    public Page<MeterReading> getReadingHistory(String meterId, Pageable pageable) {
        return meterReadingRepository.findByMeterIdOrderByReadingDateDesc(meterId, pageable);
    }

    public List<MeterReading> getReadingsByDateRange(LocalDateTime start, LocalDateTime end) {
        return meterReadingRepository.findByReadingDateBetween(start, end);
    }

    public Optional<MeterReading> getLatestReading(String meterId) {
        return meterReadingRepository.findFirstByMeterIdOrderByReadingDateDesc(meterId);
    }

     public Optional<MeterReading> getReadingBeforeOrOnDate(String meterId, LocalDateTime date) {
        return meterReadingRepository.findFirstByMeterIdAndReadingDateLessThanEqualOrderByReadingDateDesc(meterId, date);
    }

    // Add methods for creating, updating, deleting meters if needed (Admin functionality)
     public Meter createMeter(Meter meter) {
        // Add validation (e.g., ensure ownerId exists based on type)
        return meterRepository.save(meter);
    }

    public Optional<Meter> updateMeter(String id, Meter updatedMeter) {
        return meterRepository.findById(id).map(existingMeter -> {
            existingMeter.setType(updatedMeter.getType());
            existingMeter.setLocationDescription(updatedMeter.getLocationDescription());
            // Carefully update relationships (unit, building, complex) based on type
            existingMeter.setUnit(updatedMeter.getUnit());
            existingMeter.setBuilding(updatedMeter.getBuilding());
            existingMeter.setComplex(updatedMeter.getComplex());
            // Don't update lastReading/lastReadingDate directly here, it's updated via saveMeterReading
            return meterRepository.save(existingMeter);
        });
    }

    public boolean deleteMeter(String id) {
        if (meterRepository.existsById(id)) {
            // Consider cascading deletes or handling MeterReadings association
            meterRepository.deleteById(id);
            return true;
        }
        return false;
    }
}
