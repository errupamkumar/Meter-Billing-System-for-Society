package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.lookup.ComplexLookupDto;
import com.example.metermestrobackend.mapper.lookup.ComplexLookupMapper;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.repository.HousingComplexRepository;
import com.example.metermestrobackend.repository.RealEstateCompanyRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class HousingComplexService {

    @Autowired
    private HousingComplexRepository housingComplexRepository;

    @Autowired
    private RealEstateCompanyRepository realEstateCompanyRepository;

    @Autowired
    private ComplexLookupMapper complexLookupMapper; // Inject mapper if needed for entity conversion

    public List<HousingComplex> getAllComplexes() {
        return housingComplexRepository.findAll();
    }

    public Optional<HousingComplex> getComplexById(String id) {
        return housingComplexRepository.findById(id);
    }

    @Transactional
    public HousingComplex createComplex(ComplexLookupDto dto) {
        // Map DTO to Entity (Assuming ComplexLookupMapper has toEntity or create a dedicated mapper)
        HousingComplex complex = new HousingComplex(); // Or use mapper
        complex.setName(dto.getName());
        complex.setAddress(dto.getAddress());
        complex.setState(dto.getState());
        complex.setStateCode(dto.getStateCode());

        // Link RealEstateCompany
        if (dto.getRealEstateCompanyId() != null) {
            RealEstateCompany company = realEstateCompanyRepository.findById(dto.getRealEstateCompanyId())
                    .orElseThrow(() -> new EntityNotFoundException("RealEstateCompany not found with ID: " + dto.getRealEstateCompanyId()));
            complex.setRealEstateCompany(company);
        } else {
            throw new IllegalArgumentException("RealEstateCompany ID is required to create a HousingComplex.");
        }

        return housingComplexRepository.save(complex);
    }

    @Transactional
    public HousingComplex updateComplex(ComplexLookupDto dto) {
        HousingComplex existingComplex = housingComplexRepository.findById(dto.getId())
                .orElseThrow(() -> new EntityNotFoundException("HousingComplex not found with ID: " + dto.getId()));

        // Update fields from DTO
        existingComplex.setName(dto.getName());
        existingComplex.setAddress(dto.getAddress());
        existingComplex.setState(dto.getState());
        existingComplex.setStateCode(dto.getStateCode());

        // Update RealEstateCompany link if changed
        if (dto.getRealEstateCompanyId() != null &&
                (existingComplex.getRealEstateCompany() == null || !dto.getRealEstateCompanyId().equals(existingComplex.getRealEstateCompany().getId()))) {
            RealEstateCompany company = realEstateCompanyRepository.findById(dto.getRealEstateCompanyId())
                    .orElseThrow(() -> new EntityNotFoundException("RealEstateCompany not found with ID: " + dto.getRealEstateCompanyId()));
            existingComplex.setRealEstateCompany(company);
        } else if (dto.getRealEstateCompanyId() == null) {
            throw new IllegalArgumentException("RealEstateCompany ID cannot be null for an existing HousingComplex.");
        }

        return housingComplexRepository.save(existingComplex);
    }

    @Transactional
    public boolean deleteComplex(String id) {
        if (housingComplexRepository.existsById(id)) {
            // Consider checking for dependent entities (Buildings) before deletion
            // if cascading delete is not desired or needs confirmation.
            housingComplexRepository.deleteById(id);
            return true;
        }
        return false;
    }
}
