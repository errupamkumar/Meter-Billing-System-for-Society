package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.HousingComplex;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HousingComplexRepository extends JpaRepository<HousingComplex, String> {
    List<HousingComplex> findByRealEstateCompanyId(String companyId);
}
