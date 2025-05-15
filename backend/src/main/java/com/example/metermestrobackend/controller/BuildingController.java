package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.BuildingDto;
import com.example.metermestrobackend.mapper.BuildingMapper;
import com.example.metermestrobackend.model.Building;
import com.example.metermestrobackend.service.BuildingService;
import jakarta.validation.Valid; // Enable validation
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/buildings") // Base path for building operations
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')") // Secure endpoints - adjust roles as needed
public class BuildingController {

    private static final Logger log = LoggerFactory.getLogger(BuildingController.class);

    @Autowired
    private BuildingService buildingService;

    @Autowired
    private BuildingMapper buildingMapper;

    // Endpoint to get all buildings
    @GetMapping
    public ResponseEntity<List<BuildingDto>> getAllBuildings() {
        log.info("GET /api/buildings called");
        List<Building> buildings = buildingService.getAllBuildings();
        List<BuildingDto> buildingDtos = buildingMapper.toDto(buildings);
        log.info("Returning {} buildings", buildingDtos.size());
        return ResponseEntity.ok(buildingDtos);
    }

    // Endpoint to get a single building by ID
    @GetMapping("/{id}")
    public ResponseEntity<BuildingDto> getBuildingById(@PathVariable String id) {
        log.info("GET /api/buildings/{} called", id);
        Optional<Building> building = buildingService.getBuildingById(id);
        return building.map(b -> ResponseEntity.ok(buildingMapper.toDto(b)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Endpoint to create a new building
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')") // Only ADMIN can create
    public ResponseEntity<BuildingDto> createBuilding(@Valid @RequestBody BuildingDto buildingDto) {
        log.info("POST /api/buildings called with data: {}", buildingDto);
        try {
            Building createdBuilding = buildingService.createBuilding(buildingDto);
            log.info("Building created with ID: {}", createdBuilding.getId());
            return new ResponseEntity<>(buildingMapper.toDto(createdBuilding), HttpStatus.CREATED);
        } catch (Exception e) {
            log.error("Error creating building: {}", e.getMessage(), e);
            // Return a more specific error based on the exception (e.g., 400 for bad request, 404 for missing complex)
            if (e instanceof jakarta.persistence.EntityNotFoundException) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null); // Or a custom error DTO
            }
            return ResponseEntity.internalServerError().body(null);
        }
    }

    // Endpoint to update an existing building
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')") // Only ADMIN can update
    public ResponseEntity<BuildingDto> updateBuilding(@PathVariable String id, @Valid @RequestBody BuildingDto buildingDto) {
        log.info("PUT /api/buildings/{} called with data: {}", id, buildingDto);
        if (buildingDto.getId() != null && !id.equals(buildingDto.getId())) {
            log.warn("Path ID {} does not match body ID {}", id, buildingDto.getId());
            return ResponseEntity.badRequest().build();
        }
        buildingDto.setId(id); // Ensure ID from path is used

        try {
            Optional<Building> updatedBuilding = buildingService.updateBuilding(buildingDto);
            return updatedBuilding.map(b -> {
                log.info("Building updated successfully: {}", b.getId());
                return ResponseEntity.ok(buildingMapper.toDto(b));
            }).orElseGet(() -> {
                log.warn("Building not found for update with ID: {}", id);
                return ResponseEntity.notFound().build();
            });
        } catch (Exception e) {
            log.error("Error updating building {}: {}", id, e.getMessage(), e);
            if (e instanceof jakarta.persistence.EntityNotFoundException) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null); // Or a custom error DTO
            }
            return ResponseEntity.internalServerError().body(null);
        }
    }

    // Endpoint to delete a building
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')") // Only ADMIN can delete
    public ResponseEntity<Void> deleteBuilding(@PathVariable String id) {
        log.info("DELETE /api/buildings/{} called", id);
        boolean deleted = buildingService.deleteBuilding(id);
        if (deleted) {
            log.info("Building deleted successfully: {}", id);
            return ResponseEntity.noContent().build();
        } else {
            log.warn("Building not found for deletion with ID: {}", id);
            return ResponseEntity.notFound().build();
        }
    }

}
