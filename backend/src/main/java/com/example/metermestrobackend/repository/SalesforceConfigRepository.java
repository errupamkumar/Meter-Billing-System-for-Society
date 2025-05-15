package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.SalesforceConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SalesforceConfigRepository extends JpaRepository<SalesforceConfig, String> {
    // Since ID is fixed to "singleton", findById("singleton") will be used.
    // Optionally, add a specific finder if needed, though not strictly necessary for a singleton.
    Optional<SalesforceConfig> findById(String id);
}
