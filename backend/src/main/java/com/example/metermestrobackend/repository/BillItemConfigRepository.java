package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.BillItemConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface BillItemConfigRepository extends JpaRepository<BillItemConfig, String> {

    // Find configs potentially applicable based on date, complex, and building type
    @Query("SELECT bic FROM BillItemConfig bic " +
           "WHERE bic.validFrom <= :billingDate " +
           "AND (bic.validUntil IS NULL OR bic.validUntil >= :billingDate) " +
           "AND (bic.housingComplex.id = :complexId OR bic.housingComplex IS NULL) " + // Match specific complex OR global
           "AND (bic.buildingType = :buildingType OR bic.buildingType IS NULL)") // Match specific type OR global/complex-wide
    List<BillItemConfig> findApplicableConfigs(
            @Param("billingDate") LocalDate billingDate,
            @Param("complexId") String complexId,
            @Param("buildingType") String buildingType);

    List<BillItemConfig> findAllByOrderByDisplayOrderAsc();

    List<BillItemConfig> findByHousingComplexId(String complexId);

    List<BillItemConfig> findByBuildingType(String buildingType);

    /**
     * Finds BillItemConfigs that are either global or specific to the given complex,
     * and are valid for the provided billing date.
     * This is typically used for selecting items for monthly batch generation.
     * @param complexId The ID of the HousingComplex.
     * @param billingDate The date for which the configurations should be valid.
     * @return A list of matching BillItemConfigs, ordered by displayOrder.
     */
    @Query("SELECT bic FROM BillItemConfig bic " +
            "WHERE (bic.housingComplex.id = :complexId OR bic.housingComplex IS NULL) " +
            "AND bic.validFrom <= :billingDate " +
            "AND (bic.validUntil IS NULL OR bic.validUntil >= :billingDate) " +
            "ORDER BY bic.displayOrder ASC, bic.description ASC")
    List<BillItemConfig> findForComplexOrGlobalByDate(
            @Param("complexId") String complexId,
            @Param("billingDate") LocalDate billingDate);
}
