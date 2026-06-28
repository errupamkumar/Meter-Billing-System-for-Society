package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.Amenity;
import com.example.metermestrobackend.repository.AmenityRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** CRUD for a society's amenities. All reads/writes are tenant-scoped by the filter + listener. */
@Service
public class AmenityService {

    private final AmenityRepository amenityRepository;

    public AmenityService(AmenityRepository amenityRepository) {
        this.amenityRepository = amenityRepository;
    }

    public List<Amenity> listAll() {
        return amenityRepository.findAll();
    }

    public List<Amenity> listActive() {
        return amenityRepository.findByActiveTrue();
    }

    public Amenity get(String id) {
        return amenityRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Amenity not found: " + id));
    }

    @Transactional
    public Amenity create(Amenity amenity) {
        amenity.setId(null); // ensure insert; societyId auto-stamped by the tenant listener
        return amenityRepository.save(amenity);
    }

    @Transactional
    public Amenity update(String id, Amenity incoming) {
        Amenity existing = get(id);
        existing.setName(incoming.getName());
        existing.setDescription(incoming.getDescription());
        existing.setCategory(incoming.getCategory());
        existing.setMaxConcurrentBookings(incoming.getMaxConcurrentBookings());
        existing.setOpeningTime(incoming.getOpeningTime());
        existing.setClosingTime(incoming.getClosingTime());
        existing.setAdvanceBookingDays(incoming.getAdvanceBookingDays());
        existing.setRequiresApproval(incoming.isRequiresApproval());
        existing.setFee(incoming.getFee());
        existing.setActive(incoming.isActive());
        return amenityRepository.save(existing);
    }

    @Transactional
    public void delete(String id) {
        amenityRepository.delete(get(id));
    }
}
