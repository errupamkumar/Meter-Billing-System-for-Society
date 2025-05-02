package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.Bill;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface BillRepository extends JpaRepository<Bill, String> {
    List<Bill> findByUnitIdOrderByBillYearDescBillMonthDesc(String unitId);
    Page<Bill> findByUnitIdOrderByBillYearDescBillMonthDesc(String unitId, Pageable pageable);
    Optional<Bill> findByBillNumber(String billNumber);
    List<Bill> findByBillYearAndBillMonth(int year, int month);
    List<Bill> findByStatus(Bill.BillStatus status);
    List<Bill> findByDueDateBeforeAndStatusNotIn(LocalDate date, List<Bill.BillStatus> excludedStatuses);
}
