package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.model.SupportTicket;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
public class SupportTicketDto {
    private String id;
    private String residentUserId;
    private String residentName;
    private String assignedStaffUserId;
    private String assignedStaffName;
    private String title;
    private String description;
    private SupportTicket.TicketCategory category;
    private SupportTicket.TicketStatus status;
    private SupportTicket.TicketPriority priority;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime resolvedAt;
    private List<SupportTicketCommentDto> comments;
}
