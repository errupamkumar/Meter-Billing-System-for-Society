package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.CreateUserDto;
import com.example.metermestrobackend.dto.UpdateUserDto;
import com.example.metermestrobackend.dto.UserDto;
import com.example.metermestrobackend.model.User;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2025-05-13T15:25:44+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
)
@Component
public class UserMapperImpl implements UserMapper {

    @Override
    public UserDto toDto(User user) {
        if ( user == null ) {
            return null;
        }

        UserDto userDto = new UserDto();

        userDto.setRole( roleToString( user.getRole() ) );
        userDto.setStatus( statusToString( user.getStatus() ) );
        userDto.setEmail( user.getEmail() );
        userDto.setId( user.getId() );
        userDto.setName( user.getName() );

        return userDto;
    }

    @Override
    public List<UserDto> toDto(List<User> users) {
        if ( users == null ) {
            return null;
        }

        List<UserDto> list = new ArrayList<UserDto>( users.size() );
        for ( User user : users ) {
            list.add( toDto( user ) );
        }

        return list;
    }

    @Override
    public User createDtoToEntity(CreateUserDto dto) {
        if ( dto == null ) {
            return null;
        }

        User user = new User();

        user.setRole( stringToRole( dto.getRole() ) );
        user.setStatus( stringToStatus( dto.getStatus() ) );
        user.setEmail( dto.getEmail() );
        user.setName( dto.getName() );

        return user;
    }

    @Override
    public void updateEntityFromDto(UpdateUserDto dto, User entity) {
        if ( dto == null ) {
            return;
        }

        if ( dto.getRole() != null ) {
            entity.setRole( stringToRole( dto.getRole() ) );
        }
        if ( dto.getStatus() != null ) {
            entity.setStatus( stringToStatus( dto.getStatus() ) );
        }
        if ( dto.getEmail() != null ) {
            entity.setEmail( dto.getEmail() );
        }
        if ( dto.getId() != null ) {
            entity.setId( dto.getId() );
        }
        if ( dto.getName() != null ) {
            entity.setName( dto.getName() );
        }
    }
}
