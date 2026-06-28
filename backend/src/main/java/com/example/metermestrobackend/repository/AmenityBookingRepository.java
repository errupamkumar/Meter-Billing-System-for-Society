package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.AmenityBooking;
import com.example.metermestrobackend.model.AmenityBooking.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AmenityBookingRepository extends JpaRepository<AmenityBooking, String> {

    List<AmenityBooking> findByUserIdOrderByStartAtDesc(String userId);

    List<AmenityBooking> findByStatusOrderByStartAtAsc(BookingStatus status);

    /**
     * Bookings for an amenity that overlap [start, end) and still hold the slot
     * (PENDING or APPROVED). Two intervals overlap when existing.start < newEnd AND
     * existing.end > newStart. Used to enforce the amenity's maxConcurrentBookings.
     */
    @org.springframework.data.jpa.repository.Query("""
            select b from AmenityBooking b
            where b.amenityId = :amenityId
              and b.status in (com.example.metermestrobackend.model.AmenityBooking$BookingStatus.PENDING,
                               com.example.metermestrobackend.model.AmenityBooking$BookingStatus.APPROVED)
              and b.startAt < :end
              and b.endAt > :start
            """)
    List<AmenityBooking> findOverlapping(@Param("amenityId") String amenityId,
                                         @Param("start") LocalDateTime start,
                                         @Param("end") LocalDateTime end);
}
