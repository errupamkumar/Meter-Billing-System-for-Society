package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.Unit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UnitRepository extends JpaRepository<Unit, String> {
    List<Unit> findByBuildingId(String buildingId);
    // Find unit by building and unit number (case-insensitive)
    Optional<Unit> findByBuildingIdAndNumberIgnoreCase(String buildingId, String number);
}
