package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class LookupService {

     private static final Logger log = LoggerFactory.getLogger(LookupService.class);

    @Autowired
    private HousingComplexRepository complexRepository;
    @Autowired
    private BuildingRepository buildingRepository;
    @Autowired
    private UnitRepository unitRepository;
    @Autowired
    private UnitResidentRepository unitResidentRepository; // Needed to get resident names for units

    public List<HousingComplex> getAllComplexes() {
        log.debug("Fetching all housing complexes");
        return complexRepository.findAll();
    }

    public List<Building> getBuildingsInComplex(String complexId) {
         log.debug("Fetching buildings for complex ID: {}", complexId);
        return buildingRepository.findByHousingComplexId(complexId);
    }


    public List<Building> getAllBuildings() { // Added helper to get all buildings
        log.debug("Fetching all buildings for lookup");
        return buildingRepository.findAll();
    }

    public List<Unit> getUnitsInBuilding(String buildingId) {
        log.debug("Fetching units for building ID: {}", buildingId);
        return unitRepository.findByBuildingId(buildingId);
    }

    // Helper method to get units along with their primary resident's name for display
    public List<UnitWithResident> getUnitsInBuildingWithResident(String buildingId) {
        log.debug("Fetching units with resident info for building ID: {}", buildingId);
        List<Unit> units = unitRepository.findByBuildingId(buildingId);
        return units.stream().map(this::mapUnitToUnitWithResident).collect(Collectors.toList());
    }

    // Helper method to get ALL units along with their primary resident's name for display
    public List<UnitWithResident> getAllUnitsWithResident() {
        log.debug("Fetching all units with resident info");
        List<Unit> units = unitRepository.findAll();
        return units.stream().map(this::mapUnitToUnitWithResident).collect(Collectors.toList());
    }

    // Common mapping function
    private UnitWithResident mapUnitToUnitWithResident(Unit unit) {
        List<UnitResident> residents = unitResidentRepository.findByUnitId(unit.getId());
        User primaryResident = findPrimaryResident(residents);
        String residentName = (primaryResident != null) ? primaryResident.getName() : "Vacant";
        return new UnitWithResident(unit, residentName);
    }


    // Helper to find the primary resident (owner first, then any resident)
    private User findPrimaryResident(List<UnitResident> residents) {
        return residents.stream()
                .filter(r -> r.getRelationshipType() == UnitResident.RelationshipType.OWNER)
                .findFirst()
                .map(UnitResident::getUser)
                .orElseGet(() -> residents.isEmpty() ? null : residents.get(0).getUser());
    }

    // Simple wrapper class to hold Unit and resident name
    public record UnitWithResident(Unit unit, String residentName) {}
}
