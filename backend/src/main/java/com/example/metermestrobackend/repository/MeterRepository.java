package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.Meter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MeterRepository extends JpaRepository<Meter, String> {
    List<Meter> findByUnitId(String unitId);
    List<Meter> findByBuildingIdAndType(String buildingId, Meter.MeterType type);
    List<Meter> findByComplexIdAndType(String complexId, Meter.MeterType type);
    List<Meter> findByLocationDescriptionContainingIgnoreCase(String description);
    List<Meter> findByType(Meter.MeterType type);

    // Fetch meters relevant for a unit (its own meter)
    Optional<Meter> findByUnitIdAndType(String unitId, Meter.MeterType type);

    // Fetch meters relevant for a building (its common meters)
    // Already defined: List<Meter> findByBuildingIdAndType(String buildingId, Meter.MeterType type);

    // Fetch meters relevant for a complex (its common meters)
    // Removed duplicate: List<Meter> findByComplexIdAndType(String complexId, Meter.MeterType type);
}

