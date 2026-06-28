package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.CreateSupportTicketCommentDto;
import com.example.metermestrobackend.dto.SupportTicketCommentDto;
import com.example.metermestrobackend.model.SupportTicket;
import com.example.metermestrobackend.model.SupportTicketComment;
import com.example.metermestrobackend.model.User;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-06-28T16:24:56+0530",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Azul Systems, Inc.)"
)
@Component
public class SupportTicketCommentMapperImpl implements SupportTicketCommentMapper {

    @Override
    public SupportTicketCommentDto toDto(SupportTicketComment comment) {
        if ( comment == null ) {
            return null;
        }

        SupportTicketCommentDto supportTicketCommentDto = new SupportTicketCommentDto();

        supportTicketCommentDto.setSupportTicketId( commentSupportTicketId( comment ) );
        supportTicketCommentDto.setCommenterUserId( commentCommenterId( comment ) );
        supportTicketCommentDto.setCommenterName( commentCommenterName( comment ) );
        supportTicketCommentDto.setId( comment.getId() );
        supportTicketCommentDto.setText( comment.getText() );
        supportTicketCommentDto.setCreatedAt( comment.getCreatedAt() );

        return supportTicketCommentDto;
    }

    @Override
    public List<SupportTicketCommentDto> toDto(List<SupportTicketComment> comments) {
        if ( comments == null ) {
            return null;
        }

        List<SupportTicketCommentDto> list = new ArrayList<SupportTicketCommentDto>( comments.size() );
        for ( SupportTicketComment supportTicketComment : comments ) {
            list.add( toDto( supportTicketComment ) );
        }

        return list;
    }

    @Override
    public SupportTicketComment fromCreateDto(CreateSupportTicketCommentDto createDto) {
        if ( createDto == null ) {
            return null;
        }

        SupportTicketComment supportTicketComment = new SupportTicketComment();

        supportTicketComment.setText( createDto.getText() );

        return supportTicketComment;
    }

    private String commentSupportTicketId(SupportTicketComment supportTicketComment) {
        if ( supportTicketComment == null ) {
            return null;
        }
        SupportTicket supportTicket = supportTicketComment.getSupportTicket();
        if ( supportTicket == null ) {
            return null;
        }
        String id = supportTicket.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String commentCommenterId(SupportTicketComment supportTicketComment) {
        if ( supportTicketComment == null ) {
            return null;
        }
        User commenter = supportTicketComment.getCommenter();
        if ( commenter == null ) {
            return null;
        }
        String id = commenter.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String commentCommenterName(SupportTicketComment supportTicketComment) {
        if ( supportTicketComment == null ) {
            return null;
        }
        User commenter = supportTicketComment.getCommenter();
        if ( commenter == null ) {
            return null;
        }
        String name = commenter.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
