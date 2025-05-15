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
    long countByBillYearAndBillMonth(int year, int month); // Added for bill number generation
    Optional<Bill> findByUnitIdAndBillYearAndBillMonth(String unitId, int year, int month); // Added to check existing bill
    List<Bill> findByStatus(Bill.BillStatus status);
    List<Bill> findByDueDateBeforeAndStatusNotIn(LocalDate date, List<Bill.BillStatus> excludedStatuses);

    /**
     * Finds bills with specific statuses and due date falling within a given range.
     * @param statuses List of BillStatus to include.
     * @param startDate The start of the due date range (inclusive).
     * @param endDate The end of the due date range (inclusive).
     * @return A list of matching bills.
     */
    List<Bill> findByStatusInAndDueDateBetween(List<Bill.BillStatus> statuses, LocalDate startDate, LocalDate endDate);
}


