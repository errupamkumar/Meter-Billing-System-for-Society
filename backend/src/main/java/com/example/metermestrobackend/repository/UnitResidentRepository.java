package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.UnitResident;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.model.Unit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.Collection;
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

    /** Residents of many units at once, with their user (list screens: one query instead of one per unit). */
    @Query("select ur from UnitResident ur join fetch ur.user where ur.unit.id in :unitIds order by ur.id")
    List<UnitResident> findWithUserByUnitIdIn(@Param("unitIds") Collection<String> unitIds);

    /** Unit links of many users at once, with unit and building (one query instead of one per user). */
    @Query("select ur from UnitResident ur join fetch ur.unit u join fetch u.building where ur.user.id in :userIds order by ur.id")
    List<UnitResident> findWithUnitByUserIdIn(@Param("userIds") Collection<String> userIds);
}
