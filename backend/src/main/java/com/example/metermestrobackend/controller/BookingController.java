package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.BookingRequestDto;
import com.example.metermestrobackend.model.AmenityBooking;
import com.example.metermestrobackend.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Amenity booking workflow. Residents create and view their own bookings and may cancel;
 * staff/admins review the queue and approve/reject. Tenant-scoped.
 */
@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<AmenityBooking> create(@Valid @RequestBody BookingRequestDto request) {
        return ResponseEntity.ok(bookingService.createBooking(request));
    }

    @GetMapping("/my")
    public ResponseEntity<List<AmenityBooking>> myBookings() {
        return ResponseEntity.ok(bookingService.myBookings());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ResponseEntity<List<AmenityBooking>> all() {
        return ResponseEntity.ok(bookingService.allBookings());
    }

    @GetMapping("/pending")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ResponseEntity<List<AmenityBooking>> pending() {
        return ResponseEntity.ok(bookingService.pendingBookings());
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ResponseEntity<AmenityBooking> approve(@PathVariable String id) {
        return ResponseEntity.ok(bookingService.decide(id, true));
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ResponseEntity<AmenityBooking> reject(@PathVariable String id) {
        return ResponseEntity.ok(bookingService.decide(id, false));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<AmenityBooking> cancel(@PathVariable String id) {
        return ResponseEntity.ok(bookingService.cancel(id));
    }
}
