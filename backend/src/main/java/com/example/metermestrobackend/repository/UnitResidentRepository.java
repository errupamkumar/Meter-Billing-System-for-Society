package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.UnitResident;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.model.Unit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface UnitResidentRepository extends JpaRepository<UnitResident, String> {
    List<UnitResident> findByUnitId(String unitId);
    List<UnitResident> findByUserId(String userId);
    Optional<UnitResident> findByUnitIdAndUserId(String unitId, String userId);
    // Find primary resident (owner) for a unit
    Optional<UnitResident> findByUnitIdAndRelationshipType(String unitId, UnitResident.RelationshipType relationshipType);
    // Find the first association for a user (useful for getting primary residence details)
    Optional<UnitResident> findFirstByUserId(String userId);
    int countByUnit_Building_Id(String buildingId);
}
