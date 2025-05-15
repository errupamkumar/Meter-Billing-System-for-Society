package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.LedgerEntry;
import com.example.metermestrobackend.model.Unit;
import com.example.metermestrobackend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, String> {

    List<LedgerEntry> findByUserAndUnitOrderByEntryDateAscCreatedAtAsc(User user, Unit unit);

    List<LedgerEntry> findByUserIdAndUnitIdAndEntryDateBeforeOrderByEntryDateAscCreatedAtAsc(String userId, String unitId, LocalDate date);

    List<LedgerEntry> findByUserIdAndUnitIdAndEntryDateBetweenOrderByEntryDateAscCreatedAtAsc(String userId, String unitId, LocalDate startDate, LocalDate endDate);

    Optional<LedgerEntry> findFirstByUserAndUnitOrderByEntryDateDescCreatedAtDesc(User user, Unit unit);

    boolean existsByRelatedBillId(String billId);
    boolean existsByRelatedPaymentId(String paymentId);

    @Query("SELECT SUM(COALESCE(le.debitAmount, 0) - COALESCE(le.creditAmount, 0)) FROM LedgerEntry le WHERE le.user.id = :userId AND le.unit.id = :unitId AND le.entryDate < :asOfDate")
    Optional<BigDecimal> getBalanceAsOfDate(@Param("userId") String userId, @Param("unitId") String unitId, @Param("asOfDate") LocalDate asOfDate);
}
