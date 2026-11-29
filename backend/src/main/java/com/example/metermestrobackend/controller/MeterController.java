package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.MeterDto;
import com.example.metermestrobackend.dto.MeterReadingDto;
import com.example.metermestrobackend.dto.MeterReadingRequest;
import com.example.metermestrobackend.dto.CreateMeterRequestDto; // Import Create DTO
import com.example.metermestrobackend.dto.UpdateMeterRequestDto; // Import Update DTO
import com.example.metermestrobackend.mapper.MeterMapper;
import com.example.metermestrobackend.mapper.MeterReadingMapper;
import com.example.metermestrobackend.model.Meter;
import com.example.metermestrobackend.model.MeterReading;
import com.example.metermestrobackend.service.MeterService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/meters")
public class MeterController {

    private static final Logger log = LoggerFactory.getLogger(MeterController.class);


    @Autowired
    private MeterService meterService;

    @Autowired
    private MeterMapper meterMapper;

    @Autowired
    private MeterReadingMapper meterReadingMapper;


    // --- Meter Endpoints ---

    @GetMapping
    @PreAuthorize("@access.isOffice()")
    public ResponseEntity<List<MeterDto>> getAllMeters(@RequestParam(required = false) Meter.MeterType type) {
        log.info("GET /api/meters called with type: {}", type);
        List<Meter> meters;
        if (type != null) {
            meters = meterService.getMetersByType(type);
        } else {
            meters = meterService.getAllMeters();
        }
        return ResponseEntity.ok(meterMapper.toDto(meters));
    }

    @GetMapping("/{meterId}")
    @PreAuthorize("@access.canViewMeter(#meterId)")
    public ResponseEntity<MeterDto> getMeterById(@PathVariable String meterId) {
        log.info("GET /api/meters/{} called", meterId);
        Optional<Meter> meter = meterService.getMeterById(meterId);
        return meter.map(m -> ResponseEntity.ok(meterMapper.toDto(m)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')") // Only Admin or Staff can create meters
    public ResponseEntity<MeterDto> createMeter(@Valid @RequestBody CreateMeterRequestDto createDto) {
        log.info("POST /api/meters called with data: {}", createDto);
        try {
            Meter createdMeter = meterService.createMeter(createDto);
            log.info("Meter created successfully with ID: {}", createdMeter.getId());
            return new ResponseEntity<>(meterMapper.toDto(createdMeter), HttpStatus.CREATED);
        } catch (Exception e) {
            log.error("Error creating meter: {}", e.getMessage(), e);
            // Consider returning a more specific error response
            return ResponseEntity.badRequest().body(null); // Or internal server error
        }
    }

    @PutMapping("/{meterId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')") // Only Admin or Staff can update meters
    public ResponseEntity<MeterDto> updateMeter(@PathVariable String meterId, @Valid @RequestBody UpdateMeterRequestDto updateDto) {
        log.info("PUT /api/meters/{} called with data: {}", meterId, updateDto);
        try {
            return meterService.updateMeter(meterId, updateDto)
                    .map(updatedMeter -> {
                        log.info("Meter updated successfully: {}", updatedMeter.getId());
                        return ResponseEntity.ok(meterMapper.toDto(updatedMeter));
                    })
                    .orElseGet(() -> {
                        log.warn("Meter not found for update with ID: {}", meterId);
                        return ResponseEntity.notFound().build();
                    });
        } catch (Exception e) {
            log.error("Error updating meter {}: {}", meterId, e.getMessage(), e);
            return ResponseEntity.badRequest().body(null); // Or internal server error
        }
    }

    @DeleteMapping("/{meterId}")
    @PreAuthorize("hasRole('ADMIN')") // Only Admin can delete meters
    public ResponseEntity<Void> deleteMeter(@PathVariable String meterId) {
        log.info("DELETE /api/meters/{} called", meterId);
        boolean deleted = meterService.deleteMeter(meterId);
        if (deleted) {
            log.info("Meter deleted successfully: {}", meterId);
            return ResponseEntity.noContent().build();
        } else {
            log.warn("Meter not found for deletion with ID: {}", meterId);
            return ResponseEntity.notFound().build();
        }
    }


    // Endpoint to get meters for a specific unit
    @GetMapping("/unit/{unitId}")
    @PreAuthorize("@access.canViewUnit(#unitId)")
    public ResponseEntity<MeterDto> getMetersForUnit(@PathVariable String unitId) {
        log.info("GET /api/meters/unit/{} called", unitId);
        Optional<Meter> meters = meterService.getMetersForUnit(unitId);
        return ResponseEntity.ok(meterMapper.toDto(meters.orElseGet(null)));
    }

    // Add endpoints for getting common building/complex meters if needed


    // --- Meter Reading Endpoints ---

    @PostMapping("/{meterId}/readings")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')") // Only Admin or Staff can add readings
    public ResponseEntity<MeterReadingDto> addMeterReading(
            @PathVariable String meterId,
            @Valid @RequestBody MeterReadingRequest request,
            Authentication authentication) { // Inject Authentication to get logged-in user

        String userEmail = authentication.getName(); // Get email of logged-in user
        log.info("POST /api/meters/{}/readings called by user: {}", meterId, userEmail);
        log.debug("Request body: {}", request);


        MeterReading savedReading = meterService.saveMeterReading(
                meterId,
                request.getReadingValue(),
                request.getReadingDate(),
                request.getNotes(),
                userEmail
        );
        log.info("Meter reading saved successfully for meterId: {}", meterId);
        return ResponseEntity.ok(meterReadingMapper.toDto(savedReading));
    }

    @GetMapping("/{meterId}/readings")
    @PreAuthorize("@access.canViewMeter(#meterId)")
    public ResponseEntity<Page<MeterReadingDto>> getReadingHistory(
            @PathVariable String meterId,
            Pageable pageable) {
        log.info("GET /api/meters/{}/readings called with pageable: {}", meterId, pageable);
        Page<MeterReading> readingsPage = meterService.getReadingHistory(meterId, pageable);
        return ResponseEntity.ok(readingsPage.map(meterReadingMapper::toDto));
    }

    @GetMapping("/{meterId}/readings/latest")
    @PreAuthorize("@access.canViewMeter(#meterId)")
    public ResponseEntity<MeterReadingDto> getLatestReading(@PathVariable String meterId) {
        log.info("GET /api/meters/{}/readings/latest called", meterId);
        Optional<MeterReading> latestReading = meterService.getLatestReading(meterId);
        return latestReading.map(reading -> ResponseEntity.ok(meterReadingMapper.toDto(reading)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
