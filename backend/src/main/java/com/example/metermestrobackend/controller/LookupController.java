package com.example.metermestrobackend.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import com.example.metermestrobackend.dto.lookup.BuildingLookupDto;
import com.example.metermestrobackend.dto.lookup.ComplexLookupDto;
import com.example.metermestrobackend.dto.lookup.UnitLookupDto;
import com.example.metermestrobackend.mapper.lookup.BuildingLookupMapper;
import com.example.metermestrobackend.mapper.lookup.ComplexLookupMapper;
import com.example.metermestrobackend.mapper.lookup.UnitLookupMapper;
import com.example.metermestrobackend.service.LookupService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

@RestController
@RequestMapping("/api/lookup")
public class LookupController {

    private static final Logger log = LoggerFactory.getLogger(LookupController.class);

    @Autowired
    private LookupService lookupService;

    @Autowired
    private ComplexLookupMapper complexLookupMapper;
    @Autowired
    private BuildingLookupMapper buildingLookupMapper;
    @Autowired
    private UnitLookupMapper unitLookupMapper;

    @GetMapping("/complexes")
    @PreAuthorize("@access.isOffice()")
    public ResponseEntity<List<ComplexLookupDto>> getAllComplexes() {
        log.info("GET /api/lookup/complexes called");
        List<ComplexLookupDto> complexes = complexLookupMapper.toDto(lookupService.getAllComplexes());
        return ResponseEntity.ok(complexes);
    }

    @GetMapping("/complexes/{complexId}/buildings")
    @PreAuthorize("@access.isOffice()")
    public ResponseEntity<List<BuildingLookupDto>> getBuildingsInComplex(@PathVariable String complexId) {
        log.info("GET /api/lookup/complexes/{}/buildings called", complexId);
        List<BuildingLookupDto> buildings = buildingLookupMapper.toDto(lookupService.getBuildingsInComplex(complexId));
        return ResponseEntity.ok(buildings);
    }

    @GetMapping("/buildings") // Added endpoint to get all buildings for lookup
    @PreAuthorize("@access.isOffice()")
    public ResponseEntity<List<BuildingLookupDto>> getAllBuildings() {
        log.info("GET /api/lookup/buildings called");
        List<BuildingLookupDto> buildings = buildingLookupMapper.toDto(lookupService.getAllBuildings());
        return ResponseEntity.ok(buildings);
    }

    @GetMapping("/buildings/{buildingId}/units")
    @PreAuthorize("@access.isOffice()")
    public ResponseEntity<List<UnitLookupDto>> getUnitsInBuilding(@PathVariable String buildingId) {
        log.info("GET /api/lookup/buildings/{}/units called", buildingId);
        List<UnitLookupDto> units = unitLookupMapper.toDto(lookupService.getUnitsInBuildingWithResident(buildingId));
        return ResponseEntity.ok(units);
    }

    @GetMapping("/units") // Added endpoint to get all units for lookup
    @PreAuthorize("@access.isOffice()")
    public ResponseEntity<List<UnitLookupDto>> getAllUnitsWithResidents() {
        log.info("GET /api/lookup/units called");
        List<UnitLookupDto> units = unitLookupMapper.toDto(lookupService.getAllUnitsWithResident());
        return ResponseEntity.ok(units);
    }
}
