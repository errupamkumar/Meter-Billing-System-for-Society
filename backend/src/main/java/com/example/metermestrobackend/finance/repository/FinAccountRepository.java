package com.example.metermestrobackend.finance.repository;

import com.example.metermestrobackend.finance.model.FinAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FinAccountRepository extends JpaRepository<FinAccount, String> {
    List<FinAccount> findBySocietyIdOrderByCodeAsc(String societyId);
    Optional<FinAccount> findBySocietyIdAndSystemKey(String societyId, String systemKey);
    boolean existsBySocietyIdAndCode(String societyId, String code);
    long countBySocietyId(String societyId);
}
