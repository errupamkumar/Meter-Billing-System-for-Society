
package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.CreateMeterRequestDto;
import com.example.metermestrobackend.dto.MeterReadingDto;
import com.example.metermestrobackend.dto.UpdateMeterRequestDto;
import com.example.metermestrobackend.mapper.MeterReadingMapper;
import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.*;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import jakarta.persistence.criteria.Predicate;


import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections; // Import Collections
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class MeterService {

    private static final Logger log = LoggerFactory.getLogger(MeterService.class);


    @Autowired
    private MeterRepository meterRepository;

    @Autowired
    private MeterReadingRepository meterReadingRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MeterReadingMapper meterReadingMapper;

    @Autowired
    private UnitRepository unitRepository;
    @Autowired
    private BuildingRepository buildingRepository;
    @Autowired
    private HousingComplexRepository complexRepository;


    public List<Meter> getAllMeters() {
        return meterRepository.findAll();
    }

    public Optional<Meter> getMeterById(String meterId) {
        return meterRepository.findById(meterId);
    }

    /**
     * Illustrative method to fetch a meter by ID and return it as a List.
     * This demonstrates how to correctly convert an Optional<Meter> to a List<Meter>.
     * An incorrect direct return of findById would cause the "incompatible types" error
     * if the method signature was List<Meter>.
     * @param meterId The ID of the meter to fetch.
     * @return A list containing the meter if found, or an empty list otherwise.
     */
    public List<Meter> getMeterByIdAsList(String meterId) {
        // Incorrect way that would cause "Optional<Meter> cannot be converted to List<Meter>":
        // return meterRepository.findById(meterId);

        // Correct way:
        return meterRepository.findById(meterId)
                .map(Collections::singletonList) // If present, wrap it in a list
                .orElse(Collections.emptyList()); // If not present, return an empty list
    }


    public List<Meter> getMetersByType(Meter.MeterType type) {
        return meterRepository.findByType(type);
    }

    public List<Meter> getMetersByLocationDescription(String description) {
        return meterRepository.findByLocationDescriptionContainingIgnoreCase(description);
    }

    public Optional<Meter> getMetersForUnit(String unitId) {
        return meterRepository.findByUnitIdAndType(unitId, Meter.MeterType.UNIT);
    }

    public List<Meter> getCommonMetersForBuilding(String buildingId) {
        return meterRepository.findByBuildingIdAndType(buildingId, Meter.MeterType.BUILDING_COMMON);
    }

    public List<Meter> getCommonMetersForComplex(String complexId) {
        HousingComplex complex = complexRepository.findById(complexId)
                .orElseThrow(() -> new EntityNotFoundException("Complex not found with ID: " + complexId));

        List<Meter> complexCommonMeters = meterRepository.findByComplexIdAndType(complexId, Meter.MeterType.COMPLEX_COMMON);

        List<Meter> buildingCommonMetersInComplex = complex.getBuildings().stream()
                .flatMap(building -> meterRepository.findByBuildingIdAndType(building.getId(), Meter.MeterType.BUILDING_COMMON).stream())
                .collect(Collectors.toList());

        List<Meter> allCommonMeters = new ArrayList<>(complexCommonMeters);
        allCommonMeters.addAll(buildingCommonMetersInComplex);

        log.debug("Found {} common meters for complex {}: {} direct complex, {} building common.",
                allCommonMeters.size(), complexId, complexCommonMeters.size(), buildingCommonMetersInComplex.size());

        return allCommonMeters.stream().distinct().collect(Collectors.toList());
    }

    @Transactional
    public MeterReading saveMeterReading(String meterId, BigDecimal readingValue, LocalDateTime readingDate, String notes, String enteredByEmail) {
        log.info("Saving meter reading for meterId: {}, value: {}, date: {}", meterId, readingValue, readingDate);
        Meter meter = meterRepository.findById(meterId)
                .orElseThrow(() -> new EntityNotFoundException("Meter not found with ID: " + meterId));

        User enteredByUser = userRepository.findByEmail(enteredByEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + enteredByEmail));

        Optional<MeterReading> lastReadingOpt = meterReadingRepository.findFirstByMeterIdOrderByReadingDateDesc(meterId);

        boolean flagged = false;
        if (lastReadingOpt.isPresent()) {
            if (readingValue.compareTo(lastReadingOpt.get().getReadingValue()) < 0) {
                flagged = true;
                log.warn("Warning: New reading {} for meter {} is lower than previous reading {}. Flagging.",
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

        MeterReading savedReading = meterReadingRepository.save(newReading);
        log.info("Meter reading entity saved with ID: {}", savedReading.getId());


        if (meter.getLastReadingDate() == null || readingDate.isAfter(meter.getLastReadingDate())) {
            meter.setLastReading(readingValue);
            meter.setLastReadingDate(readingDate);
            meter.setLastReadingMonth(readingDate.getMonthValue());
            meter.setLastReadingYear(readingDate.getYear());
            meterRepository.save(meter);
            log.info("Updated Meter {} last reading details.", meterId);
        } else {
            log.warn("Meter {} last reading details not updated as the new reading date {} is not after the current last reading date {}.",
                    meterId, readingDate, meter.getLastReadingDate());
        }


        return savedReading;
    }

    public Page<MeterReading> getReadingHistory(String meterId, Pageable pageable) {
        return meterReadingRepository.findByMeterIdOrderByReadingDateDesc(meterId, pageable);
    }

    public List<MeterReading> getReadingsByDateRange(LocalDateTime start, LocalDateTime end) {
        return meterReadingRepository.findByReadingDateBetween(start, end);
    }

    public List<MeterReading> getReadingsByMonthAndYear(int year, int month) {
        return meterReadingRepository.findByReadingYearAndReadingMonthOrderByReadingDateDesc(year, month);
    }

    public List<MeterReading> getReadingsByMeterAndMonthYear(String meterId, int year, int month) {
        return meterReadingRepository.findByMeterIdAndReadingYearAndReadingMonthOrderByReadingDateDesc(meterId, year, month);
    }


    public Optional<MeterReading> getLatestReading(String meterId) {
        return meterReadingRepository.findFirstByMeterIdOrderByReadingDateDesc(meterId);
    }

    public Optional<MeterReading> getReadingBeforeOrOnDate(String meterId, LocalDateTime date) {
        return meterReadingRepository.findFirstByMeterIdAndReadingDateLessThanEqualOrderByReadingDateDesc(meterId, date);
    }


    public Page<MeterReadingDto> searchReadings(String meterId, LocalDateTime startDate, LocalDateTime endDate, Boolean flagged, Pageable pageable) {
        log.debug("Building specification for search - meterId: {}, startDate: {}, endDate: {}, flagged: {}",
                meterId, startDate, endDate, flagged);

        Specification<MeterReading> spec = (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(meterId)) {
                log.trace("Adding meterId predicate: {}", meterId);
                predicates.add(criteriaBuilder.equal(root.get("meter").get("id"), meterId));
            }
            if (startDate != null) {
                log.trace("Adding startDate predicate: {}", startDate);
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("readingDate"), startDate));
            }
            if (endDate != null) {
                log.trace("Adding endDate predicate: {}", endDate);
                predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("readingDate"), endDate));
            }
            if (flagged != null) {
                log.trace("Adding flagged predicate: {}", flagged);
                predicates.add(criteriaBuilder.equal(root.get("flagged"), flagged));
            }

            if (pageable.getSort().isUnsorted()) {
                query.orderBy(criteriaBuilder.desc(root.get("readingDate")));
            }
            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };

        log.debug("Executing specification query with pageable: {}", pageable);
        Page<MeterReading> readingPage = meterReadingRepository.findAll(spec, pageable);
        log.debug("Specification query returned {} readings.", readingPage.getNumberOfElements());
        return readingPage.map(meterReadingMapper::toDto);
    }


    public Page<MeterReading> getMeterReadingsByUserId(String userId, Pageable pageable) {
        return meterReadingRepository.findByEnteredByUserId(userId, pageable);
    }

    @Transactional
    public Meter createMeter(CreateMeterRequestDto dto) {
        log.info("Creating meter with ID (Serial): {}", dto.getId());
        if (meterRepository.existsById(dto.getId())) {
            throw new IllegalArgumentException("Meter with ID " + dto.getId() + " already exists.");
        }
        Meter meter = new Meter();
        meter.setId(dto.getId());
        meter.setType(dto.getType());
        if (dto.getUtilityType() != null) {
            meter.setUtilityType(dto.getUtilityType());
        }
        meter.setLocationDescription(dto.getLocationDescription());

        setMeterOwnerAndDenormalizedFields(meter, dto.getType(), dto.getUnitId(), dto.getBuildingId(), dto.getComplexId());

        return meterRepository.save(meter);
    }

    @Transactional
    public Optional<Meter> updateMeter(String meterId, UpdateMeterRequestDto dto) {
        log.info("Updating meter with ID: {}", meterId);
        return meterRepository.findById(meterId).map(existingMeter -> {
            existingMeter.setType(dto.getType());
            if (dto.getUtilityType() != null) {
                existingMeter.setUtilityType(dto.getUtilityType());
            }
            existingMeter.setLocationDescription(dto.getLocationDescription());

            setMeterOwnerAndDenormalizedFields(existingMeter, dto.getType(), dto.getUnitId(), dto.getBuildingId(), dto.getComplexId());


            return meterRepository.save(existingMeter);
        });
    }

    private void setMeterOwnerAndDenormalizedFields(Meter meter, Meter.MeterType type, String unitId, String buildingId, String complexId) {

        meter.setUnit(null);
        meter.setBuilding(null);
        meter.setComplex(null);

        switch (type) {
            case UNIT:
                if (!StringUtils.hasText(unitId)) {
                    throw new IllegalArgumentException("Unit ID is required for UNIT type meter.");
                }
                Unit unit = unitRepository.findById(unitId)
                        .orElseThrow(() -> new EntityNotFoundException("Unit not found with ID: " + unitId));
                meter.setUnit(unit);
                meter.setBuilding(unit.getBuilding());
                meter.setComplex(unit.getBuilding().getHousingComplex());
                break;
            case BUILDING_COMMON:
                if (!StringUtils.hasText(buildingId)) {
                    throw new IllegalArgumentException("Building ID is required for BUILDING_COMMON type meter.");
                }
                Building building = buildingRepository.findById(buildingId)
                        .orElseThrow(() -> new EntityNotFoundException("Building not found with ID: " + buildingId));
                meter.setBuilding(building);
                meter.setComplex(building.getHousingComplex());
                break;
            case COMPLEX_COMMON:
                if (!StringUtils.hasText(complexId)) {
                    throw new IllegalArgumentException("Complex ID is required for COMPLEX_COMMON type meter.");
                }
                HousingComplex housingComplex = complexRepository.findById(complexId)
                        .orElseThrow(() -> new EntityNotFoundException("HousingComplex not found with ID: " + complexId));
                meter.setComplex(housingComplex);
                break;
            default:
                throw new IllegalArgumentException("Invalid meter type specified.");
        }
    }


    @Transactional
    public boolean deleteMeter(String id) {
        log.info("Attempting to delete meter with ID: {}", id);
        if (meterRepository.existsById(id)) {

            meterRepository.deleteById(id);
            log.info("Meter deleted successfully: {}", id);
            return true;
        }
        log.warn("Meter not found for deletion with ID: {}", id);
        return false;
    }
}

