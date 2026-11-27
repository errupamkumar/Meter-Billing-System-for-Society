package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.BuildingDto;
import com.example.metermestrobackend.mapper.BuildingMapper;
import com.example.metermestrobackend.model.Building;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.repository.BuildingRepository;
import com.example.metermestrobackend.repository.HousingComplexRepository; // Add dependency
import jakarta.persistence.EntityNotFoundException; // Use jakarta persistence exception
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional; // Use spring transaction

import java.util.List;
import java.util.Optional;

@Service
public class BuildingService {

    private static final Logger log = LoggerFactory.getLogger(BuildingService.class);

    @Autowired
    private BuildingRepository buildingRepository;

    @Autowired
    private HousingComplexRepository housingComplexRepository; // Inject complex repo

    @Autowired
    private BuildingMapper buildingMapper; // Inject mapper

    public List<Building> getAllBuildings() {
        log.debug("Fetching all buildings");
        return buildingRepository.findAll();
    }

    public Optional<Building> getBuildingById(String id) {
        log.debug("Fetching building by ID: {}", id);
        return buildingRepository.findById(id);
    }

    @Transactional
    public Building createBuilding(BuildingDto buildingDto) {
        log.info("Attempting to create building: {}", buildingDto.getName());
        Building building = buildingMapper.toEntity(buildingDto);
        building.setId(null); // ignore client-supplied ids; see RealEstateCompanyController#createCompany

        // Fetch and set the HousingComplex
        HousingComplex complex = housingComplexRepository.findById(buildingDto.getHousingComplexId())
                .orElseThrow(() -> {
                    log.error("HousingComplex not found with ID: {}", buildingDto.getHousingComplexId());
                    return new EntityNotFoundException("HousingComplex not found with ID: " + buildingDto.getHousingComplexId());
                });
        building.setHousingComplex(complex);
        building.setMeterCapacityWatts(buildingDto.getMeterCapacityWatts());
        log.debug("Linked building to complex: {}", complex.getName());

        Building savedBuilding = buildingRepository.save(building);
        log.info("Building created successfully with ID: {}", savedBuilding.getId());
        return savedBuilding;
    }

    @Transactional
    public Optional<Building> updateBuilding(BuildingDto buildingDto) {
        log.info("Attempting to update building with ID: {}", buildingDto.getId());
        return buildingRepository.findById(buildingDto.getId()).map(existingBuilding -> {
            log.debug("Found existing building: {}", existingBuilding.getName());
            // Update fields from DTO
            existingBuilding.setName(buildingDto.getName());
            existingBuilding.setType(buildingDto.getType());
            existingBuilding.setMeterCapacityWatts(buildingDto.getMeterCapacityWatts());

            // Check if HousingComplex needs updating
            if (!existingBuilding.getHousingComplex().getId().equals(buildingDto.getHousingComplexId())) {
                log.debug("Updating housing complex link from {} to {}", existingBuilding.getHousingComplex().getId(), buildingDto.getHousingComplexId());
                HousingComplex newComplex = housingComplexRepository.findById(buildingDto.getHousingComplexId())
                        .orElseThrow(() -> {
                            log.error("New HousingComplex not found with ID: {}", buildingDto.getHousingComplexId());
                            return new EntityNotFoundException("HousingComplex not found with ID: " + buildingDto.getHousingComplexId());
                        });
                existingBuilding.setHousingComplex(newComplex);
                log.debug("Relinked building to new complex: {}", newComplex.getName());
            }

            Building updatedBuilding = buildingRepository.save(existingBuilding);
            log.info("Building updated successfully: {}", updatedBuilding.getId());
            return updatedBuilding;
        });
    }

    @Transactional
    public boolean deleteBuilding(String id) {
        log.info("Attempting to delete building with ID: {}", id);
        if (buildingRepository.existsById(id)) {
            // Consider adding checks for dependent entities (Units) before deletion
            // if cascading delete is not desired or needs confirmation.
            buildingRepository.deleteById(id);
            log.info("Building deleted successfully: {}", id);
            return true;
        } else {
            log.warn("Building not found for deletion with ID: {}", id);
            return false;
        }
    }
}
