package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.SupportTicketCommentDto;
import com.example.metermestrobackend.dto.CreateSupportTicketCommentDto;
import com.example.metermestrobackend.model.SupportTicketComment;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface SupportTicketCommentMapper {

    @Mapping(target = "supportTicketId", source = "supportTicket.id")
    @Mapping(target = "commenterUserId", source = "commenter.id")
    @Mapping(target = "commenterName", source = "commenter.name")
    SupportTicketCommentDto toDto(SupportTicketComment comment);

    List<SupportTicketCommentDto> toDto(List<SupportTicketComment> comments);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "supportTicket", ignore = true) // Set in service
    @Mapping(target = "commenter", ignore = true) // Set in service
    @Mapping(target = "createdAt", ignore = true)
    SupportTicketComment fromCreateDto(CreateSupportTicketCommentDto createDto);
}
