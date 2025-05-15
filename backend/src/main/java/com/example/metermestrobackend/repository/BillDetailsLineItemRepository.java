package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.BillDetailsLineItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BillDetailsLineItemRepository extends JpaRepository<BillDetailsLineItem, String> {
    List<BillDetailsLineItem> findByBillIdOrderByDisplayOrderAsc(String billId);

    /**
     * Checks if any BillDetailsLineItem references the given BillItemConfig ID.
     * @param billItemConfigId The ID of the BillItemConfig to check.
     * @return true if any line item references the config, false otherwise.
     */
    boolean existsByBillItemConfigId(String billItemConfigId);
}
