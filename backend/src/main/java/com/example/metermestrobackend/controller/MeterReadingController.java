package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.MeterReadingDto;
import com.example.metermestrobackend.service.MeterService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/meter-readings") // Changed base path
public class MeterReadingController {

    private static final Logger log = LoggerFactory.getLogger(MeterReadingController.class);

    @Autowired
    private MeterService meterService;

    @GetMapping("/search")
    public ResponseEntity<Page<MeterReadingDto>> searchReadings(
            @RequestParam(required = false) String meterId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(required = false) Boolean flagged,
            Pageable pageable) {

        log.info("searchReadings method called");
        log.info("GET /api/meter-readings/search called with params - meterId: {}, startDate: {}, endDate: {}, flagged: {}, pageable: {}",
                 meterId, startDate, endDate, flagged, pageable);

        Page<MeterReadingDto> results = meterService.searchReadings(meterId, startDate, endDate, flagged, pageable);

        log.info("Returning {} readings matching criteria.", results.getNumberOfElements());
        return ResponseEntity.ok(results);
    }

    // Other reading-specific endpoints could go here if needed
}
