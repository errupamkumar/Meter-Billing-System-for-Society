package com.example.metermestrobackend.utils;

import com.example.metermestrobackend.model.UnitResident;
import com.example.metermestrobackend.repository.UnitResidentRepository; // Assuming you use a repository
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.List;

@Component // or @Service if it has more complex logic
public class ResidentUtils {

    @Autowired // Assuming you use Spring Data JPA repositories
    private UnitResidentRepository unitResidentRepository;

    /**
     * Counts the number of active residents in a given building.
     * @param buildingId The ID of the building.
     * @return The count of active residents.
     */
    public int countActiveResidentsInBuilding(String buildingId) {
      return unitResidentRepository.countByUnit_Building_Id(buildingId);
    }

    // You might also need methods to get residents for a complex, etc.
}