package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.SocietyFeature;
import com.example.metermestrobackend.tenancy.FeatureKey;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SocietyFeatureRepository extends JpaRepository<SocietyFeature, String> {

    // Reads are automatically scoped to the current society by the tenant filter.
    List<SocietyFeature> findBySocietyId(String societyId);

    Optional<SocietyFeature> findBySocietyIdAndFeatureKey(String societyId, FeatureKey featureKey);
}
