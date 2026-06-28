package com.example.metermestrobackend.service.notification;

import com.example.metermestrobackend.model.UserChannelPreference;
import com.example.metermestrobackend.repository.UserChannelPreferenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.Map;

/**
 * Per-user notification channel opt-in/out. Channels default to enabled unless a row says
 * otherwise, so users only need to record the channels they want to mute. IN_APP cannot be
 * disabled (it is the in-product notification list).
 */
@Service
public class ChannelPreferenceService {

    private final UserChannelPreferenceRepository repository;

    public ChannelPreferenceService(UserChannelPreferenceRepository repository) {
        this.repository = repository;
    }

    public boolean isEnabled(String userId, NotificationChannel channel) {
        if (channel == NotificationChannel.IN_APP) {
            return true;
        }
        return repository.findByUserIdAndChannel(userId, channel)
                .map(UserChannelPreference::isEnabled)
                .orElse(true);
    }

    /** Effective enabled-state for every channel for a user. */
    public Map<NotificationChannel, Boolean> getPreferences(String userId) {
        Map<NotificationChannel, Boolean> result = new EnumMap<>(NotificationChannel.class);
        for (NotificationChannel channel : NotificationChannel.values()) {
            result.put(channel, true);
        }
        for (UserChannelPreference pref : repository.findByUserId(userId)) {
            result.put(pref.getChannel(), pref.isEnabled());
        }
        result.put(NotificationChannel.IN_APP, true); // always on
        return result;
    }

    @Transactional
    public void setPreference(String userId, NotificationChannel channel, boolean enabled) {
        UserChannelPreference pref = repository.findByUserIdAndChannel(userId, channel)
                .orElseGet(() -> {
                    UserChannelPreference p = new UserChannelPreference();
                    p.setUserId(userId);
                    p.setChannel(channel);
                    return p;
                });
        pref.setEnabled(enabled);
        repository.save(pref);
    }
}
