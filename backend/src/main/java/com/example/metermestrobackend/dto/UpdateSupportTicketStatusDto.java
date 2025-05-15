package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.SupportTicket;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateSupportTicketStatusDto {
    @NotNull(message = "New status is required.")
    private SupportTicket.TicketStatus status;
}
