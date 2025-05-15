package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AssignSupportTicketDto {
    @NotBlank(message = "Staff User ID is required for assignment.")
    private String staffUserId;
}
