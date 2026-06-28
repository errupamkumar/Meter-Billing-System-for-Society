package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

/** A resident's request to book an amenity for a time window. */
@Data
public class BookingRequestDto {

    @NotEmpty(message = "amenityId is required.")
    private String amenityId;

    @NotNull(message = "startAt is required.")
    private LocalDateTime startAt;

    @NotNull(message = "endAt is required.")
    private LocalDateTime endAt;

    /** Optional unit the booking (and any fee) is associated with. */
    private String unitId;

    private String notes;
}
