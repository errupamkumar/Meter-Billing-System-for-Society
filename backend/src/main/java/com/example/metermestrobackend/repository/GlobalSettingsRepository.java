package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.GlobalSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface GlobalSettingsRepository extends JpaRepository<GlobalSettings, Long> {

    /** Settings for a specific society. */
    Optional<GlobalSettings> findFirstBySocietyId(String societyId);

    /** The platform-wide default row (societyId IS NULL), used as a fallback. */
    Optional<GlobalSettings> findFirstBySocietyIdIsNull();
}