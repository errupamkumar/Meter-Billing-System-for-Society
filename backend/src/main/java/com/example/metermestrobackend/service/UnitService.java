package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.CreateUnitDto;
import com.example.metermestrobackend.dto.UnitDto;
import com.example.metermestrobackend.dto.UpdateUnitDto;
import com.example.metermestrobackend.mapper.UnitMapper;
import com.example.metermestrobackend.model.Building;
import com.example.metermestrobackend.model.Unit;
import com.example.metermestrobackend.model.UnitResident;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.BuildingRepository;
import com.example.metermestrobackend.repository.UnitRepository;
import com.example.metermestrobackend.repository.UnitResidentRepository;
import com.example.metermestrobackend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class UnitService {

    private static final Logger log = LoggerFactory.getLogger(UnitService.class);

    @Autowired
    private UnitRepository unitRepository;

    @Autowired
    private BuildingRepository buildingRepository; // To link the building

    @Autowired
    private UnitResidentRepository unitResidentRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UnitMapper unitMapper; // To map DTOs

    public List<Unit> getAllUnits() {
        log.debug("Fetching all units");
        return unitRepository.findAll();
    }

    public Optional<Unit> getUnitById(String id) {
        log.debug("Fetching unit by ID: {}", id);
        return unitRepository.findById(id);
    }

    public List<Unit> getUnitsByBuilding(String buildingId) {
        log.debug("Fetching units for building ID: {}", buildingId);
        return unitRepository.findByBuildingId(buildingId);
    }

    @Transactional
    public Unit createUnit(CreateUnitDto createDto) {
        log.info("Attempting to create unit: {}", createDto.getNumber());
        Unit unit = unitMapper.createDtoToEntity(createDto);

        // Fetch and set the Building
        Building building = buildingRepository.findById(createDto.getBuildingId())
                .orElseThrow(() -> {
                    log.error("Building not found with ID: {}", createDto.getBuildingId());
                    return new EntityNotFoundException("Building not found with ID: " + createDto.getBuildingId());
                });
        unit.setBuilding(building);
        log.debug("Linked unit to building: {}", building.getName());

        // TODO: Handle initial resident assignment if needed based on DTO

        Unit savedUnit = unitRepository.save(unit);
        log.info("Unit created successfully with ID: {}", savedUnit.getId());
        return savedUnit;
    }

    @Transactional
    public Optional<Unit> updateUnit(UpdateUnitDto updateDto) {
        log.info("Attempting to update unit with ID: {}", updateDto.getId());
        return unitRepository.findById(updateDto.getId()).map(existingUnit -> {
            log.debug("Found existing unit: {}", existingUnit.getNumber());

            // Use mapper to update fields (area, number)
            unitMapper.updateEntityFromDto(updateDto, existingUnit);

            // Check if Building needs updating
            if (!existingUnit.getBuilding().getId().equals(updateDto.getBuildingId())) {
                log.debug("Updating building link from {} to {}", existingUnit.getBuilding().getId(), updateDto.getBuildingId());
                Building newBuilding = buildingRepository.findById(updateDto.getBuildingId())
                        .orElseThrow(() -> {
                            log.error("New Building not found with ID: {}", updateDto.getBuildingId());
                            return new EntityNotFoundException("Building not found with ID: " + updateDto.getBuildingId());
                        });
                existingUnit.setBuilding(newBuilding);
                log.debug("Relinked unit to new building: {}", newBuilding.getName());
            }

            Unit updatedUnit = unitRepository.save(existingUnit);
            log.info("Unit updated successfully: {}", updatedUnit.getId());
            return updatedUnit;
        });
    }

    @Transactional
    public boolean deleteUnit(String id) {
        log.info("Attempting to delete unit with ID: {}", id);
        if (unitRepository.existsById(id)) {
            // Consider checks for dependent entities (Meters, Residents, Bills) before deletion
            unitRepository.deleteById(id);
            log.info("Unit deleted successfully: {}", id);
            return true;
        } else {
            log.warn("Unit not found for deletion with ID: {}", id);
            return false;
        }
    }

    @Transactional
    public void addResidentToUnit(String unitId, String userId, UnitResident.RelationshipType relationshipType) {
        log.info("Adding resident {} to unit {} with relationship {}", userId, unitId, relationshipType);
        Unit unit = unitRepository.findById(unitId)
                .orElseThrow(() -> new EntityNotFoundException("Unit not found with ID: " + unitId));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with ID: " + userId));

        // Check if the association already exists
        Optional<UnitResident> existingAssociation = unitResidentRepository.findByUnitIdAndUserId(unitId, userId);
        if (existingAssociation.isPresent()) {
            log.warn("Resident {} is already associated with unit {}", userId, unitId);
            throw new IllegalStateException("This resident is already associated with this unit.");
        }

        UnitResident unitResident = new UnitResident();
        unitResident.setUnit(unit);
        unitResident.setUser(user);
        unitResident.setRelationshipType(relationshipType);
        unitResidentRepository.save(unitResident);
        log.info("Resident {} added to unit {}", userId, unitId);
    }

    @Transactional
    public void removeResidentFromUnit(String unitId, String userId) {
        log.info("Removing resident {} from unit {}", userId, unitId);
        Unit unit = unitRepository.findById(unitId)
                .orElseThrow(() -> new EntityNotFoundException("Unit not found with ID: " + unitId));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with ID: " + userId));

        Optional<UnitResident> unitResidentOpt = unitResidentRepository.findByUnitIdAndUserId(unitId, userId);
        if (unitResidentOpt.isPresent()) {
            unitResidentRepository.delete(unitResidentOpt.get());
            log.info("Resident {} removed from unit {}", userId, unitId);
        } else {
            log.warn("No association found between resident {} and unit {}", userId, unitId);
            throw new EntityNotFoundException("No association found between this resident and this unit.");
        }
    }

    // Add methods for managing residents of a unit (add/remove)
    // e.g., addResidentToUnit(String unitId, String userId, RelationshipType type)
    // e.g., removeResidentFromUnit(String unitId, String userId)
}
