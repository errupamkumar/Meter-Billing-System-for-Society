package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.RealEstateCompany;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RealEstateCompanyRepository extends JpaRepository<RealEstateCompany, String> {
}
