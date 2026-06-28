package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.CreateSupportTicketDto;
import com.example.metermestrobackend.dto.SupportTicketDto;
import com.example.metermestrobackend.model.SupportTicket;
import com.example.metermestrobackend.model.User;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-06-28T16:24:56+0530",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Azul Systems, Inc.)"
)
@Component
public class SupportTicketMapperImpl implements SupportTicketMapper {

    @Autowired
    private SupportTicketCommentMapper supportTicketCommentMapper;

    @Override
    public SupportTicketDto toDto(SupportTicket supportTicket) {
        if ( supportTicket == null ) {
            return null;
        }

        SupportTicketDto supportTicketDto = new SupportTicketDto();

        supportTicketDto.setResidentUserId( supportTicketResidentId( supportTicket ) );
        supportTicketDto.setResidentName( supportTicketResidentName( supportTicket ) );
        supportTicketDto.setAssignedStaffUserId( supportTicketAssignedStaffId( supportTicket ) );
        supportTicketDto.setAssignedStaffName( supportTicketAssignedStaffName( supportTicket ) );
        supportTicketDto.setId( supportTicket.getId() );
        supportTicketDto.setTitle( supportTicket.getTitle() );
        supportTicketDto.setDescription( supportTicket.getDescription() );
        supportTicketDto.setCategory( supportTicket.getCategory() );
        supportTicketDto.setStatus( supportTicket.getStatus() );
        supportTicketDto.setPriority( supportTicket.getPriority() );
        supportTicketDto.setCreatedAt( supportTicket.getCreatedAt() );
        supportTicketDto.setUpdatedAt( supportTicket.getUpdatedAt() );
        supportTicketDto.setResolvedAt( supportTicket.getResolvedAt() );
        supportTicketDto.setComments( supportTicketCommentMapper.toDto( supportTicket.getComments() ) );

        return supportTicketDto;
    }

    @Override
    public List<SupportTicketDto> toDto(List<SupportTicket> supportTickets) {
        if ( supportTickets == null ) {
            return null;
        }

        List<SupportTicketDto> list = new ArrayList<SupportTicketDto>( supportTickets.size() );
        for ( SupportTicket supportTicket : supportTickets ) {
            list.add( toDto( supportTicket ) );
        }

        return list;
    }

    @Override
    public SupportTicket fromCreateDto(CreateSupportTicketDto createDto) {
        if ( createDto == null ) {
            return null;
        }

        SupportTicket supportTicket = new SupportTicket();

        supportTicket.setTitle( createDto.getTitle() );
        supportTicket.setDescription( createDto.getDescription() );
        supportTicket.setCategory( createDto.getCategory() );
        supportTicket.setPriority( createDto.getPriority() );

        return supportTicket;
    }

    private String supportTicketResidentId(SupportTicket supportTicket) {
        if ( supportTicket == null ) {
            return null;
        }
        User resident = supportTicket.getResident();
        if ( resident == null ) {
            return null;
        }
        String id = resident.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String supportTicketResidentName(SupportTicket supportTicket) {
        if ( supportTicket == null ) {
            return null;
        }
        User resident = supportTicket.getResident();
        if ( resident == null ) {
            return null;
        }
        String name = resident.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String supportTicketAssignedStaffId(SupportTicket supportTicket) {
        if ( supportTicket == null ) {
            return null;
        }
        User assignedStaff = supportTicket.getAssignedStaff();
        if ( assignedStaff == null ) {
            return null;
        }
        String id = assignedStaff.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String supportTicketAssignedStaffName(SupportTicket supportTicket) {
        if ( supportTicket == null ) {
            return null;
        }
        User assignedStaff = supportTicket.getAssignedStaff();
        if ( assignedStaff == null ) {
            return null;
        }
        String name = assignedStaff.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
