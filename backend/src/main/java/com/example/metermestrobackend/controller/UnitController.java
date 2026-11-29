package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.CreateUnitDto;
import com.example.metermestrobackend.dto.UnitDto;
import com.example.metermestrobackend.dto.UpdateUnitDto;
import com.example.metermestrobackend.mapper.UnitMapper;
import com.example.metermestrobackend.model.Unit;
import com.example.metermestrobackend.model.UnitResident;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.service.UnitService;
import com.example.metermestrobackend.service.UserService;
import jakarta.persistence.EntityNotFoundException;
import jakarta.validation.Valid;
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
@RequestMapping("/api/units")
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')") // Secure endpoints
public class UnitController {

    private static final Logger log = LoggerFactory.getLogger(UnitController.class);

    @Autowired
    private UnitService unitService;

    @Autowired
    private UserService userService;

    @Autowired
    private UnitMapper unitMapper;

    // Endpoint to get all units (consider pagination for large datasets)
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('FINANCE_VIEW')")
    public ResponseEntity<List<UnitDto>> getAllUnits() {
        log.info("GET /api/units called");
        List<Unit> units = unitService.getAllUnits();
        return ResponseEntity.ok(unitMapper.toDto(units));
    }

    // Endpoint to get a single unit by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF') or @perm.billing('FINANCE_VIEW')")
    public ResponseEntity<UnitDto> getUnitById(@PathVariable String id) {
        log.info("GET /api/units/{} called", id);
        Optional<Unit> unit = unitService.getUnitById(id);
        return unit.map(u -> ResponseEntity.ok(unitMapper.toDto(u)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Endpoint to create a new unit
    @PostMapping
    public ResponseEntity<UnitDto> createUnit(@Valid @RequestBody CreateUnitDto createDto) {
        log.info("POST /api/units called with data: {}", createDto);
        try {
            Unit createdUnit = unitService.createUnit(createDto);
            log.info("Unit created with ID: {}", createdUnit.getId());
            return new ResponseEntity<>(unitMapper.toDto(createdUnit), HttpStatus.CREATED);
        } catch (Exception e) {
            log.error("Error creating unit: {}", e.getMessage(), e);
            if (e instanceof jakarta.persistence.EntityNotFoundException) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null); // e.g., Building not found
            }
            return ResponseEntity.internalServerError().body(null);
        }
    }

    // Endpoint to update an existing unit
    @PutMapping("/{id}")
    public ResponseEntity<UnitDto> updateUnit(@PathVariable String id, @Valid @RequestBody UpdateUnitDto updateDto) {
        log.info("PUT /api/units/{} called with data: {}", id, updateDto);
        if (updateDto.getId() != null && !id.equals(updateDto.getId())) {
            log.warn("Path ID {} does not match body ID {}", id, updateDto.getId());
            return ResponseEntity.badRequest().build();
        }
        updateDto.setId(id); // Ensure ID from path is used

        try {
            Optional<Unit> updatedUnit = unitService.updateUnit(updateDto);
            return updatedUnit.map(u -> {
                log.info("Unit updated successfully: {}", u.getId());
                return ResponseEntity.ok(unitMapper.toDto(u));
            }).orElseGet(() -> {
                log.warn("Unit not found for update with ID: {}", id);
                return ResponseEntity.notFound().build();
            });
        } catch (Exception e) {
            log.error("Error updating unit {}: {}", id, e.getMessage(), e);
            if (e instanceof jakarta.persistence.EntityNotFoundException) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null); // e.g., New building not found
            }
            return ResponseEntity.internalServerError().body(null);
        }
    }

    // Endpoint to delete a unit
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')") // Maybe only Admin can delete units?
    public ResponseEntity<Void> deleteUnit(@PathVariable String id) {
        log.info("DELETE /api/units/{} called", id);
        boolean deleted = unitService.deleteUnit(id);
        if (deleted) {
            log.info("Unit deleted successfully: {}", id);
            return ResponseEntity.noContent().build();
        } else {
            log.warn("Unit not found for deletion with ID: {}", id);
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/{unitId}/residents/{userId}")
    public ResponseEntity<?> addResidentToUnit(
            @PathVariable String unitId,
            @PathVariable String userId,
            @RequestParam String relationshipType) { // Accept as String
        log.info("POST /api/units/{}/residents/{} called with relationshipType: {}", unitId, userId, relationshipType);
        try {
            // Convert String to Enum here
            UnitResident.RelationshipType type;
            try {
                type = UnitResident.RelationshipType.valueOf(relationshipType.toUpperCase());
            } catch (IllegalArgumentException e) {
                log.error("Invalid relationshipType value: {}", relationshipType, e);
                return ResponseEntity.badRequest().body("Invalid relationship type: " + relationshipType +
                        ". Allowed values are OWNER, TENANT, FAMILY_MEMBER, RESIDENT.");
            }

            unitService.addResidentToUnit(unitId, userId, type);
            log.info("Resident {} added to unit {} as {}", userId, unitId, type);
            return ResponseEntity.ok().body("Resident added successfully.");
        } catch (EntityNotFoundException e) {
            log.error("Error adding resident to unit: Entity not found - {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (IllegalStateException e) {
            log.error("Error adding resident to unit: Illegal state - {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error adding resident to unit: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().body("An unexpected error occurred while adding the resident.");
        }
    }

    @DeleteMapping("/{unitId}/residents/{userId}")
    public ResponseEntity<?> removeResidentFromUnit(@PathVariable String unitId, @PathVariable String userId) {
        log.info("DELETE /api/units/{}/residents/{} called", unitId, userId);
        try {
            unitService.removeResidentFromUnit(unitId, userId);
            log.info("Resident {} removed from unit {}", userId, unitId);
            return ResponseEntity.noContent().build();
        } catch (EntityNotFoundException e) {
            log.error("Error removing resident from unit: Entity not found - {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error removing resident from unit: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().body("An unexpected error occurred while removing the resident.");
        }
    }
}
