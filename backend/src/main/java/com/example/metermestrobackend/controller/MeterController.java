package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.MeterDto;
import com.example.metermestrobackend.dto.MeterReadingDto;
import com.example.metermestrobackend.dto.MeterReadingRequest;
import com.example.metermestrobackend.mapper.MeterMapper;
import com.example.metermestrobackend.mapper.MeterReadingMapper;
import com.example.metermestrobackend.model.Meter;
import com.example.metermestrobackend.model.MeterReading;
import com.example.metermestrobackend.service.MeterService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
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
    public ResponseEntity<MeterDto> getMeterById(@PathVariable String meterId) {
         log.info("GET /api/meters/{} called", meterId);
        Optional<Meter> meter = meterService.getMeterById(meterId);
        return meter.map(m -> ResponseEntity.ok(meterMapper.toDto(m)))
                    .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Endpoint to get meters for a specific unit
    @GetMapping("/unit/{unitId}")
    public ResponseEntity<List<MeterDto>> getMetersForUnit(@PathVariable String unitId) {
        log.info("GET /api/meters/unit/{} called", unitId);
        List<Meter> meters = meterService.getMetersForUnit(unitId);
        return ResponseEntity.ok(meterMapper.toDto(meters));
    }

     // Add endpoints for getting common building/complex meters if needed


    // --- Meter Reading Endpoints ---

    @PostMapping("/{meterId}/readings")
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
    public ResponseEntity<Page<MeterReadingDto>> getReadingHistory(
            @PathVariable String meterId,
            Pageable pageable) {
        log.info("GET /api/meters/{}/readings called with pageable: {}", meterId, pageable);
        Page<MeterReading> readingsPage = meterService.getReadingHistory(meterId, pageable);
        return ResponseEntity.ok(readingsPage.map(meterReadingMapper::toDto));
    }

     @GetMapping("/{meterId}/readings/latest")
    public ResponseEntity<MeterReadingDto> getLatestReading(@PathVariable String meterId) {
        log.info("GET /api/meters/{}/readings/latest called", meterId);
        Optional<MeterReading> latestReading = meterService.getLatestReading(meterId);
        return latestReading.map(reading -> ResponseEntity.ok(meterReadingMapper.toDto(reading)))
                            .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
