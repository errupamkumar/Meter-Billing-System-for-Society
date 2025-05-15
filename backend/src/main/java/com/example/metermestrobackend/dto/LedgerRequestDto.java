package com.example.metermestrobackend.dto;

import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

@Data
public class LedgerRequestDto {
    @NotBlank(message = "User ID is required")
    private String userId;

    @NotBlank(message = "Unit ID is required")
    private String unitId;

    @NotNull(message = "From date is required")
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate fromDate;

    @NotNull(message = "To date is required")
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate toDate;
}
