
package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.ApiKey;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ApiKeyRepository extends JpaRepository<ApiKey, String> {
    Optional<ApiKey> findByIdAndIsActiveTrue(String id);
    List<ApiKey> findByUserIdAndIsActiveTrue(String userId);
    List<ApiKey> findByUserId(String userId); // For admin to list all keys of a user
    List<ApiKey> findByKeyPrefixAndIsActiveTrue(String keyPrefix); // To find candidates for validation
    Optional<ApiKey> findByKeyPrefix(String keyPrefix); // For checking uniqueness if prefix is derived
}
