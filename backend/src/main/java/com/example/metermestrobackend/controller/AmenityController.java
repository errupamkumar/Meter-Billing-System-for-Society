package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.model.Amenity;
import com.example.metermestrobackend.service.AmenityService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Amenity registry. Any authenticated member of the society can browse amenities;
 * creating/updating/deleting requires a society admin or staff. Tenant-scoped.
 */
@RestController
@RequestMapping("/api/amenities")
public class AmenityController {

    private final AmenityService amenityService;

    public AmenityController(AmenityService amenityService) {
        this.amenityService = amenityService;
    }

    @GetMapping
    public ResponseEntity<List<Amenity>> list() {
        return ResponseEntity.ok(amenityService.listAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Amenity> get(@PathVariable String id) {
        return ResponseEntity.ok(amenityService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ResponseEntity<Amenity> create(@Valid @RequestBody Amenity amenity) {
        return ResponseEntity.ok(amenityService.create(amenity));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ResponseEntity<Amenity> update(@PathVariable String id, @RequestBody Amenity amenity) {
        return ResponseEntity.ok(amenityService.update(id, amenity));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        amenityService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
