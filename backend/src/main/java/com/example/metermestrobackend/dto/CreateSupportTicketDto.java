package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.SupportTicket;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateSupportTicketDto {

    @NotBlank(message = "Title is required.")
    @Size(min = 5, max = 100, message = "Title must be between 5 and 100 characters.")
    private String title;

    @NotBlank(message = "Description is required.")
    @Size(min = 10, message = "Description must be at least 10 characters.")
    private String description;

    @NotNull(message = "Category is required.")
    private SupportTicket.TicketCategory category;

    private SupportTicket.TicketPriority priority = SupportTicket.TicketPriority.MEDIUM;
}
