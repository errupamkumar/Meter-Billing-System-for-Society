package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.BroadcastRequestDto;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.UserRepository;
import com.example.metermestrobackend.service.notification.NotificationDispatcher;
import com.example.metermestrobackend.service.notification.NotificationMessage;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Broadcast a notice to every member of the society over one or more channels (in-app, email,
 * SMS, …). The recipient list is tenant-scoped automatically, so a society admin can only reach
 * their own society. This is the multi-channel "notice board / emergency broadcast" entry point.
 */
@RestController
@RequestMapping("/api/notifications")
public class BroadcastController {

    private final UserRepository userRepository;
    private final NotificationDispatcher dispatcher;

    public BroadcastController(UserRepository userRepository, NotificationDispatcher dispatcher) {
        this.userRepository = userRepository;
        this.dispatcher = dispatcher;
    }

    @PostMapping("/broadcast")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ResponseEntity<Map<String, Object>> broadcast(@Valid @RequestBody BroadcastRequestDto request) {
        List<User> recipients = userRepository.findAll(); // tenant-scoped to the caller's society
        for (User user : recipients) {
            dispatcher.dispatch(
                    new NotificationMessage(user.getId(), user.getEmail(), user.getPhone(),
                            request.getTitle(), request.getMessage(), request.getCategory()),
                    request.getChannels());
        }
        return ResponseEntity.ok(Map.of(
                "recipients", recipients.size(),
                "channels", request.getChannels()
        ));
    }
}
