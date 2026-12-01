package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.ResidentDetailDto;
import com.example.metermestrobackend.mapper.ResidentDetailMapper;
import com.example.metermestrobackend.model.UnitResident;
import com.example.metermestrobackend.model.User; // Import User model
import com.example.metermestrobackend.repository.UnitResidentRepository;
import com.example.metermestrobackend.repository.UserRepository; // Import User repository
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.metermestrobackend.utils.Batches;

import java.util.HashMap;
import java.util.List; // Import List
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors; // Import Collectors

@Service
public class ResidentService {

    private static final Logger log = LoggerFactory.getLogger(ResidentService.class);

    @Autowired
    private UnitResidentRepository unitResidentRepository;

    @Autowired
    private UserRepository userRepository; // Inject UserRepository

    @Autowired
    private ResidentDetailMapper residentDetailMapper;

    @Transactional(readOnly = true)
    public Optional<ResidentDetailDto> getResidentDetails(String userId) {
        log.debug("Fetching resident details for user ID: {}", userId);

        // Fetch the first UnitResident association for the user.
        // This assumes a resident primarily belongs to one unit for this detail view.
        // If multiple units are possible, adjust logic to return a list or handle appropriately.
        Optional<UnitResident> unitResidentOpt = unitResidentRepository.findFirstByUserId(userId);

        if (unitResidentOpt.isEmpty()) {
            log.warn("No UnitResident record found for user ID: {}. Attempting to fetch User directly.", userId);
            // Optionally, fetch the User directly if they exist but aren't assigned a unit yet.
            return userRepository.findById(userId)
                    .filter(user -> user.getRole() == User.Role.RESIDENT) // Ensure it's a resident
                    .map(this::mapUserToResidentDetailDto); // Map basic user info
        }

        UnitResident unitResident = unitResidentOpt.get();
        log.debug("Found UnitResident association: Unit ID {}, User ID {}", unitResident.getUnit().getId(), unitResident.getUser().getId());

        // Map the entity to the DTO, including nested details
        ResidentDetailDto dto = residentDetailMapper.toDto(unitResident);

        log.debug("Mapped resident details DTO: {}", dto);
        return Optional.of(dto);
    }

    @Transactional(readOnly = true)
    public List<ResidentDetailDto> getAllResidentDetails() {
        log.debug("Fetching details for all residents.");
        // Find all users with the RESIDENT role
        List<User> residents = userRepository.findByRole(User.Role.RESIDENT);
        log.debug("Found {} users with RESIDENT role.", residents.size());

        // Every resident's unit link in one query (was one query per resident). Same rule as
        // getResidentDetails: the first link per user, or the basic user details when there is none.
        Map<String, UnitResident> firstLink = new HashMap<>();
        Batches.load(residents.stream().map(User::getId).toList(), unitResidentRepository::findWithUnitByUserIdIn)
                .forEach(ur -> firstLink.putIfAbsent(ur.getUser().getId(), ur));
        return residents.stream()
                .map(user -> {
                    UnitResident link = firstLink.get(user.getId());
                    return link != null ? residentDetailMapper.toDto(link) : mapUserToResidentDetailDto(user);
                })
                .collect(Collectors.toList());
    }

    // Helper to map a User to a basic ResidentDetailDto when no UnitResident is found
    private ResidentDetailDto mapUserToResidentDetailDto(User user) {
        ResidentDetailDto dto = new ResidentDetailDto();
        dto.setUserId(user.getId());
        dto.setName(user.getName());
        dto.setEmail(user.getEmail());
        dto.setRole(user.getRole().name());
        dto.setStatus(user.getStatus().name());
        // Unit/Building/Complex details will be null/empty
        log.debug("Mapped basic User info to ResidentDetailDto for user ID: {}", user.getId());
        return dto;
    }
}
