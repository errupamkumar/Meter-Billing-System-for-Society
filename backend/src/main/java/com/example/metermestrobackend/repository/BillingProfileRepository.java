package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.BillingProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BillingProfileRepository extends JpaRepository<BillingProfile, String> {
    Optional<BillingProfile> findBySocietyId(String societyId);
}
