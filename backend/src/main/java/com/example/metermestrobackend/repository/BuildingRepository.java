package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.Building;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BuildingRepository extends JpaRepository<Building, String> {
    List<Building> findByHousingComplexId(String complexId);
}
