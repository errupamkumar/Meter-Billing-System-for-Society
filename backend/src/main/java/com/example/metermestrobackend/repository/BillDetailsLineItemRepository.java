package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.BillDetailsLineItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BillDetailsLineItemRepository extends JpaRepository<BillDetailsLineItem, String> {
    List<BillDetailsLineItem> findByBillIdOrderByDisplayOrderAsc(String billId);
}
