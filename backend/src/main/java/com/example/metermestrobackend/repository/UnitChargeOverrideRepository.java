package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.UnitChargeOverride;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UnitChargeOverrideRepository extends JpaRepository<UnitChargeOverride, String> {
    List<UnitChargeOverride> findBySocietyIdAndUnitId(String societyId, String unitId);
    List<UnitChargeOverride> findBySocietyIdAndBillItemConfigId(String societyId, String billItemConfigId);
    Optional<UnitChargeOverride> findBySocietyIdAndUnitIdAndBillItemConfigId(String societyId, String unitId, String billItemConfigId);
}
