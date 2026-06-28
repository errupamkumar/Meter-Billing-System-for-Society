package com.example.metermestrobackend.service.notification;

import com.example.metermestrobackend.model.UserChannelPreference;
import com.example.metermestrobackend.repository.UserChannelPreferenceRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ChannelPreferenceServiceTest {

    @Mock private UserChannelPreferenceRepository repository;
    @InjectMocks private ChannelPreferenceService service;

    @Test
    void channelsDefaultToEnabled() {
        when(repository.findByUserIdAndChannel("u", NotificationChannel.EMAIL)).thenReturn(Optional.empty());
        assertTrue(service.isEnabled("u", NotificationChannel.EMAIL));
    }

    @Test
    void inAppCannotBeDisabled() {
        // No repository lookup happens for IN_APP — it is always on.
        assertTrue(service.isEnabled("u", NotificationChannel.IN_APP));
    }

    @Test
    void respectsExplicitOptOut() {
        UserChannelPreference pref = new UserChannelPreference();
        pref.setChannel(NotificationChannel.EMAIL);
        pref.setEnabled(false);
        when(repository.findByUserIdAndChannel("u", NotificationChannel.EMAIL)).thenReturn(Optional.of(pref));
        assertFalse(service.isEnabled("u", NotificationChannel.EMAIL));
    }
}
