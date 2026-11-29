package com.example.metermestrobackend.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import com.example.metermestrobackend.dto.lookup.ComplexLookupDto;
import com.example.metermestrobackend.mapper.lookup.ComplexLookupMapper;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.service.HousingComplexService; // Import the new service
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
@RequestMapping("/api/housing-complexes") // Base path for complex operations
public class HousingComplexController {

    private static final Logger log = LoggerFactory.getLogger(HousingComplexController.class);

    @Autowired
    private HousingComplexService housingComplexService; // Inject the service

    @Autowired
    private ComplexLookupMapper complexLookupMapper; // Use lookup mapper for response consistency

    // Get all complexes (similar to lookup but could be enhanced later)
    @GetMapping
    @PreAuthorize("@access.isOffice()")
    public ResponseEntity<List<ComplexLookupDto>> getAllComplexes() {
        log.info("GET /api/housing-complexes called");
        List<HousingComplex> complexes = housingComplexService.getAllComplexes();
        return ResponseEntity.ok(complexLookupMapper.toDto(complexes));
    }

    // Get a single complex by ID
    @GetMapping("/{id}")
    @PreAuthorize("@access.isOffice()")
    public ResponseEntity<ComplexLookupDto> getComplexById(@PathVariable String id) {
        log.info("GET /api/housing-complexes/{} called", id);
        Optional<HousingComplex> complex = housingComplexService.getComplexById(id);
        return complex.map(comp -> ResponseEntity.ok(complexLookupMapper.toDto(comp)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Create a new complex
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ComplexLookupDto> createComplex(@Valid @RequestBody ComplexLookupDto complexDto) {
        log.info("POST /api/housing-complexes called with data: {}", complexDto);
        HousingComplex createdComplex = housingComplexService.createComplex(complexDto);
        log.info("Complex created with ID: {}", createdComplex.getId());
        return new ResponseEntity<>(complexLookupMapper.toDto(createdComplex), HttpStatus.CREATED);
    }

    // Update an existing complex
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ComplexLookupDto> updateComplex(@PathVariable String id, @Valid @RequestBody ComplexLookupDto complexDto) {
        log.info("PUT /api/housing-complexes/{} called with data: {}", id, complexDto);
        // Ensure ID in path matches ID in body if present, and set the ID from the path
        if (complexDto.getId() != null && !id.equals(complexDto.getId())) {
            log.warn("Path ID {} does not match body ID {}", id, complexDto.getId());
            return ResponseEntity.badRequest().build();
        }
        complexDto.setId(id); // Use ID from path

        try {
            HousingComplex updatedComplex = housingComplexService.updateComplex(complexDto);
            log.info("Complex updated successfully: {}", updatedComplex.getId());
            return ResponseEntity.ok(complexLookupMapper.toDto(updatedComplex));
        } catch (RuntimeException e) { // Catch potential EntityNotFoundException from service
            log.error("Error updating complex with ID {}: {}", id, e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    // Delete a complex
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteComplex(@PathVariable String id) {
        log.info("DELETE /api/housing-complexes/{} called", id);
        boolean deleted = housingComplexService.deleteComplex(id);
        if (deleted) {
            log.info("Complex deleted successfully: {}", id);
            return ResponseEntity.noContent().build();
        } else {
            log.warn("Complex not found for deletion with ID: {}", id);
            return ResponseEntity.notFound().build();
        }
    }
}
