package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.SocietyBranding;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SocietyBrandingRepository extends JpaRepository<SocietyBranding, String> {

    Optional<SocietyBranding> findBySocietyId(String societyId);
}
