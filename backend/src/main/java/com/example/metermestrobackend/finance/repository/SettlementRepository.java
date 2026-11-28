package com.example.metermestrobackend.finance.repository;

import com.example.metermestrobackend.finance.model.Settlement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SettlementRepository extends JpaRepository<Settlement, String> {
    List<Settlement> findBySocietyIdAndKindAndDocumentIdOrderByDateAsc(String societyId, Settlement.Kind kind, String documentId);
}
