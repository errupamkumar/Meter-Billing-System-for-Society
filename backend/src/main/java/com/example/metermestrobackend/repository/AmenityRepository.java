package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.Amenity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AmenityRepository extends JpaRepository<Amenity, String> {

    // Reads are auto-scoped to the current society by the tenant filter.
    List<Amenity> findByActiveTrue();
}
