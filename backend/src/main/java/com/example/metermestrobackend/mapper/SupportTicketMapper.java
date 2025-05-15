package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.SupportTicketDto;
import com.example.metermestrobackend.dto.CreateSupportTicketDto;
import com.example.metermestrobackend.model.SupportTicket;
import com.example.metermestrobackend.model.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring", uses = {SupportTicketCommentMapper.class})
public interface SupportTicketMapper {

    @Mapping(target = "residentUserId", source = "resident.id")
    @Mapping(target = "residentName", source = "resident.name")
    @Mapping(target = "assignedStaffUserId", source = "assignedStaff.id")
    @Mapping(target = "assignedStaffName", source = "assignedStaff.name")
    SupportTicketDto toDto(SupportTicket supportTicket);

    List<SupportTicketDto> toDto(List<SupportTicket> supportTickets);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "resident", ignore = true) // Set in service
    @Mapping(target = "assignedStaff", ignore = true) // Set in service
    @Mapping(target = "status", ignore = true) // Defaulted in entity
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "resolvedAt", ignore = true)
    @Mapping(target = "comments", ignore = true)
    SupportTicket fromCreateDto(CreateSupportTicketDto createDto);
}
