package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateSupportTicketCommentDto {
    @NotBlank(message = "Comment text cannot be empty.")
    @Size(min = 1, max = 2000, message = "Comment must be between 1 and 2000 characters.")
    private String text;
}
