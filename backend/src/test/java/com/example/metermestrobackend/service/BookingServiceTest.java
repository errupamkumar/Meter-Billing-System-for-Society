package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.BookingRequestDto;
import com.example.metermestrobackend.model.Amenity;
import com.example.metermestrobackend.model.AmenityBooking;
import com.example.metermestrobackend.model.AmenityBooking.BookingStatus;
import com.example.metermestrobackend.repository.AmenityBookingRepository;
import com.example.metermestrobackend.repository.AmenityRepository;
import com.example.metermestrobackend.repository.UnitResidentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock private AmenityRepository amenityRepository;
    @Mock private AmenityBookingRepository bookingRepository;
    @Mock private UnitResidentRepository unitResidentRepository;
    @Mock private LedgerService ledgerService;

    @InjectMocks private BookingService service;

    private Amenity amenity() {
        Amenity a = new Amenity();
        a.setId("am1");
        a.setActive(true);
        a.setMaxConcurrentBookings(1);
        a.setRequiresApproval(true);
        a.setAdvanceBookingDays(30);
        a.setFee(BigDecimal.ZERO);
        return a;
    }

    private BookingRequestDto request(LocalDateTime start, LocalDateTime end) {
        BookingRequestDto r = new BookingRequestDto();
        r.setAmenityId("am1");
        r.setStartAt(start);
        r.setEndAt(end);
        return r;
    }

    @Test
    void createsPendingBookingWhenSlotIsFree() {
        when(amenityRepository.findById("am1")).thenReturn(Optional.of(amenity()));
        when(bookingRepository.findOverlapping(any(), any(), any())).thenReturn(List.of());
        when(bookingRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        LocalDateTime start = LocalDateTime.now().plusDays(2);
        AmenityBooking booking = service.createBooking(request(start, start.plusHours(2)));

        assertEquals(BookingStatus.PENDING, booking.getStatus());
    }

    @Test
    void rejectsOverlappingBooking() {
        when(amenityRepository.findById("am1")).thenReturn(Optional.of(amenity()));
        when(bookingRepository.findOverlapping(any(), any(), any()))
                .thenReturn(List.of(new AmenityBooking())); // slot already taken (capacity 1)

        LocalDateTime start = LocalDateTime.now().plusDays(2);
        assertThrows(IllegalStateException.class,
                () -> service.createBooking(request(start, start.plusHours(2))));
    }

    @Test
    void rejectsBookingInThePast() {
        when(amenityRepository.findById("am1")).thenReturn(Optional.of(amenity()));
        LocalDateTime start = LocalDateTime.now().minusDays(1);
        assertThrows(IllegalArgumentException.class,
                () -> service.createBooking(request(start, start.plusHours(2))));
    }
}
