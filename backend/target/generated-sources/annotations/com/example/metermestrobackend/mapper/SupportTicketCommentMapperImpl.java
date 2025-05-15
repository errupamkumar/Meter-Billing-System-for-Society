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
    date = "2025-05-13T15:25:43+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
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
        supportTicketCommentDto.setCreatedAt( comment.getCreatedAt() );
        supportTicketCommentDto.setId( comment.getId() );
        supportTicketCommentDto.setText( comment.getText() );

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
