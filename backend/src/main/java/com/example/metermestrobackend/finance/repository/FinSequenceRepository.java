package com.example.metermestrobackend.finance.repository;

import com.example.metermestrobackend.finance.model.FinSequence;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;

public interface FinSequenceRepository extends JpaRepository<FinSequence, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<FinSequence> findBySocietyIdAndSeries(String societyId, String series);
}
