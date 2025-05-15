package com.example.metermestrobackend.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class SupportTicketCommentDto {
    private String id;
    private String supportTicketId;
    private String commenterUserId;
    private String commenterName;
    private String text;
    private LocalDateTime createdAt;
}
