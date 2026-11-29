package com.example.metermestrobackend.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import com.example.metermestrobackend.dto.lookup.RealEstateCompanyLookupDto;
import com.example.metermestrobackend.mapper.lookup.RealEstateCompanyLookupMapper;
import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.repository.RealEstateCompanyRepository;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/companies") // Corrected mapping
public class RealEstateCompanyController {

    private static final Logger log = LoggerFactory.getLogger(RealEstateCompanyController.class);

    @Autowired
    private RealEstateCompanyRepository realEstateCompanyRepository;

    @Autowired
    private RealEstateCompanyLookupMapper realEstateCompanyLookupMapper;

    @GetMapping
    @PreAuthorize("@access.isOffice()")
    public ResponseEntity<List<RealEstateCompanyLookupDto>> getAllCompanies() {
        log.info("GET /api/companies called");
        List<RealEstateCompany> companies = realEstateCompanyRepository.findAll();
        List<RealEstateCompanyLookupDto> companyDtos = realEstateCompanyLookupMapper.toDto(companies);
        return ResponseEntity.ok(companyDtos);
    }

    @GetMapping("/{id}")
    @PreAuthorize("@access.isOffice()")
    public ResponseEntity<RealEstateCompanyLookupDto> getCompanyById(@PathVariable String id) {
        log.info("GET /api/companies/{} called", id);
        Optional<RealEstateCompany> company = realEstateCompanyRepository.findById(id);
        if (company.isPresent()) {
            RealEstateCompanyLookupDto companyDto = realEstateCompanyLookupMapper.toDto(company.get());
            return ResponseEntity.ok(companyDto);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RealEstateCompanyLookupDto> createCompany(@Valid @RequestBody RealEstateCompanyLookupDto companyDto) {
        log.info("POST /api/companies called");
        RealEstateCompany company = realEstateCompanyLookupMapper.toEntity(companyDto);
        // Ignore any client-supplied id (e.g. ""): Hibernate 7 rejects merge() of an unknown id, while
        // Hibernate 6.4 silently generated a new one. Keeps the pre-migration behaviour.
        company.setId(null);
        RealEstateCompany savedCompany = realEstateCompanyRepository.save(company);
        RealEstateCompanyLookupDto savedCompanyDto = realEstateCompanyLookupMapper.toDto(savedCompany);
        return new ResponseEntity<>(savedCompanyDto, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RealEstateCompanyLookupDto> updateCompany(@PathVariable String id, @Valid @RequestBody RealEstateCompanyLookupDto companyDto) {
        log.info("PUT /api/companies/{} called", id);
        if (!id.equals(companyDto.getId())) {
            return ResponseEntity.badRequest().build();
        }
        Optional<RealEstateCompany> existingCompany = realEstateCompanyRepository.findById(id);
        if (existingCompany.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        RealEstateCompany company = realEstateCompanyLookupMapper.toEntity(companyDto);
        // Manually preserve the housingComplexes collection from the existing entity
        company.setHousingComplexes(existingCompany.get().getHousingComplexes());

        RealEstateCompany updatedCompany = realEstateCompanyRepository.save(company);
        RealEstateCompanyLookupDto updatedCompanyDto = realEstateCompanyLookupMapper.toDto(updatedCompany);
        return ResponseEntity.ok(updatedCompanyDto);
    }


    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteCompany(@PathVariable String id) {
        log.info("DELETE /api/companies/{} called", id);
        if (realEstateCompanyRepository.existsById(id)) {
            realEstateCompanyRepository.deleteById(id);
            return ResponseEntity.noContent().build();
        } else {
            return ResponseEntity.notFound().build();
        }
    }
}

