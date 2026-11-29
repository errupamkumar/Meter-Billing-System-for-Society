package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.BookingRequestDto;
import com.example.metermestrobackend.model.Amenity;
import com.example.metermestrobackend.model.AmenityBooking;
import com.example.metermestrobackend.model.AmenityBooking.BookingStatus;
import com.example.metermestrobackend.model.UnitResident;
import com.example.metermestrobackend.repository.AmenityBookingRepository;
import com.example.metermestrobackend.repository.AmenityRepository;
import com.example.metermestrobackend.repository.UnitResidentRepository;
import com.example.metermestrobackend.security.SecurityUtils;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Booking workflow for amenities: validates requests (window, advance limit, opening hours,
 * conflict-free), enforces the approval workflow, and supports cancellation.
 */
@Service
public class BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingService.class);

    private final AmenityRepository amenityRepository;
    private final AmenityBookingRepository bookingRepository;
    private final UnitResidentRepository unitResidentRepository;
    private final LedgerService ledgerService;

    public BookingService(AmenityRepository amenityRepository, AmenityBookingRepository bookingRepository,
                          UnitResidentRepository unitResidentRepository, LedgerService ledgerService) {
        this.amenityRepository = amenityRepository;
        this.bookingRepository = bookingRepository;
        this.unitResidentRepository = unitResidentRepository;
        this.ledgerService = ledgerService;
    }

    @Transactional
    public AmenityBooking createBooking(BookingRequestDto req) {
        Amenity amenity = amenityRepository.findById(req.getAmenityId())
                .orElseThrow(() -> new EntityNotFoundException("Amenity not found: " + req.getAmenityId()));

        if (!amenity.isActive()) {
            throw new IllegalStateException("This amenity is not currently bookable.");
        }
        LocalDateTime start = req.getStartAt();
        LocalDateTime end = req.getEndAt();
        if (start == null || end == null || !end.isAfter(start)) {
            throw new IllegalArgumentException("endAt must be after startAt.");
        }
        if (start.isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Cannot book a time in the past.");
        }
        if (amenity.getAdvanceBookingDays() > 0
                && start.isAfter(LocalDateTime.now().plusDays(amenity.getAdvanceBookingDays()))) {
            throw new IllegalArgumentException(
                    "Bookings can be made at most " + amenity.getAdvanceBookingDays() + " days in advance.");
        }
        if (amenity.getOpeningTime() != null && start.toLocalTime().isBefore(amenity.getOpeningTime())) {
            throw new IllegalArgumentException("Booking starts before the amenity opens (" + amenity.getOpeningTime() + ").");
        }
        if (amenity.getClosingTime() != null && end.toLocalTime().isAfter(amenity.getClosingTime())) {
            throw new IllegalArgumentException("Booking ends after the amenity closes (" + amenity.getClosingTime() + ").");
        }

        // Conflict prevention: reject if existing PENDING/APPROVED bookings already fill capacity.
        List<AmenityBooking> overlapping = bookingRepository.findOverlapping(amenity.getId(), start, end);
        if (overlapping.size() >= Math.max(1, amenity.getMaxConcurrentBookings())) {
            throw new IllegalStateException("That time slot is already fully booked.");
        }

        AmenityBooking booking = new AmenityBooking();
        booking.setAmenityId(amenity.getId());
        booking.setUserId(SecurityUtils.getCurrentUserId());
        booking.setUnitId(req.getUnitId());
        booking.setStartAt(start);
        booking.setEndAt(end);
        booking.setNotes(req.getNotes());
        booking.setFee(amenity.getFee());
        // Auto-confirm when the amenity doesn't require approval.
        booking.setStatus(amenity.isRequiresApproval() ? BookingStatus.PENDING : BookingStatus.APPROVED);
        return bookingRepository.save(booking);
    }

    public List<AmenityBooking> myBookings() {
        return bookingRepository.findByUserIdOrderByStartAtDesc(SecurityUtils.getCurrentUserId());
    }

    public List<AmenityBooking> allBookings() {
        return bookingRepository.findAll();
    }

    public List<AmenityBooking> pendingBookings() {
        return bookingRepository.findByStatusOrderByStartAtAsc(BookingStatus.PENDING);
    }

    @Transactional
    public AmenityBooking decide(String bookingId, boolean approve) {
        AmenityBooking booking = getBooking(bookingId);
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new IllegalStateException("Only PENDING bookings can be approved or rejected.");
        }
        if (approve) {
            // Re-check conflicts at approval time in case another booking was approved meanwhile.
            List<AmenityBooking> overlapping = bookingRepository
                    .findOverlapping(booking.getAmenityId(), booking.getStartAt(), booking.getEndAt());
            long others = overlapping.stream().filter(b -> !b.getId().equals(booking.getId())).count();
            Amenity amenity = amenityRepository.findById(booking.getAmenityId())
                    .orElseThrow(() -> new EntityNotFoundException("Amenity not found"));
            if (others >= Math.max(1, amenity.getMaxConcurrentBookings())) {
                throw new IllegalStateException("That time slot is no longer available.");
            }
        }
        booking.setStatus(approve ? BookingStatus.APPROVED : BookingStatus.REJECTED);
        booking.setDecidedByUserId(SecurityUtils.getCurrentUserId());
        booking.setDecidedAt(LocalDateTime.now());
        AmenityBooking saved = bookingRepository.save(booking);

        // On approval, charge the booking fee to the resident's ledger.
        if (approve && saved.getFee() != null && saved.getFee().signum() > 0) {
            postBookingFeeToLedger(saved);
        }
        return saved;
    }

    /** Post an approved booking's fee as a DEBIT on the resident's ledger (best-effort). */
    private void postBookingFeeToLedger(AmenityBooking booking) {
        String unitId = booking.getUnitId();
        if (unitId == null) {
            // Fall back to the resident's primary unit so the charge lands on an account.
            unitId = unitResidentRepository.findFirstByUserId(booking.getUserId())
                    .map(UnitResident::getUnit).map(u -> u.getId()).orElse(null);
        }
        if (unitId == null) {
            log.warn("Booking {} approved with a fee but the resident has no unit; fee not posted to ledger.", booking.getId());
            return;
        }
        ledgerService.createDebitEntry(
                booking.getUserId(), unitId, LocalDate.now(),
                "BOOKING-" + booking.getId(),
                "Amenity booking fee", booking.getFee());
    }

    @Transactional
    public AmenityBooking cancel(String bookingId) {
        AmenityBooking booking = getBooking(bookingId);
        com.example.metermestrobackend.security.SecurityUtils.requireOwnerOrOffice(booking.getUserId(), "bookings");
        if (booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.REJECTED) {
            throw new IllegalStateException("Booking is already " + booking.getStatus() + ".");
        }
        booking.setStatus(BookingStatus.CANCELLED);
        return bookingRepository.save(booking);
    }

    private AmenityBooking getBooking(String id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Booking not found: " + id));
    }
}
