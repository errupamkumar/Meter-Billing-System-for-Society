package com.example.metermestrobackend.finance.repository;

import com.example.metermestrobackend.finance.model.FinanceSettings;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface FinanceSettingsRepository extends JpaRepository<FinanceSettings, String> {
    Optional<FinanceSettings> findBySocietyId(String societyId);
}
