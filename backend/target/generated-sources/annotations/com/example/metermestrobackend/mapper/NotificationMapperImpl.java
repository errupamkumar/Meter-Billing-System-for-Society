package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.NotificationDto;
import com.example.metermestrobackend.model.Notification;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.model.UserNotificationStatus;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-11-29T15:28:21+0530",
    comments = "version: 1.6.3, compiler: javac, environment: Java 21.0.8 (Oracle Corporation)"
)
@Component
public class NotificationMapperImpl implements NotificationMapper {

    @Override
    public NotificationDto toDto(Notification notification, UserNotificationStatus userNotificationStatus) {
        if ( notification == null && userNotificationStatus == null ) {
            return null;
        }

        NotificationDto notificationDto = new NotificationDto();

        if ( notification != null ) {
            notificationDto.setId( notification.getId() );
            notificationDto.setTitle( notification.getTitle() );
            notificationDto.setMessage( notification.getMessage() );
            notificationDto.setSenderName( notificationSenderName( notification ) );
            notificationDto.setCreatedAt( notification.getCreatedAt() );
            notificationDto.setTargetType( notification.getTargetType() );
            notificationDto.setTargetId( notification.getTargetId() );
            notificationDto.setTargetDescription( mapTargetDescription( notification ) );
        }
        if ( userNotificationStatus != null ) {
            notificationDto.setRead( userNotificationStatus.isRead() );
        }

        return notificationDto;
    }

    private String notificationSenderName(Notification notification) {
        User sender = notification.getSender();
        if ( sender == null ) {
            return null;
        }
        return sender.getName();
    }
}
