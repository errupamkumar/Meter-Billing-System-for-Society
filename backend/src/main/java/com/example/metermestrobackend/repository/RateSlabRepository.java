package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.RateSlab;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RateSlabRepository extends JpaRepository<RateSlab, String> {

    List<RateSlab> findByBillItemConfigIdOrderByFromUnitsAsc(String billItemConfigId);
}
