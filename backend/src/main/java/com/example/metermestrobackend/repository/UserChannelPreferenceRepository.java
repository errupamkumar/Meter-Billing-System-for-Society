package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.UserChannelPreference;
import com.example.metermestrobackend.service.notification.NotificationChannel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserChannelPreferenceRepository extends JpaRepository<UserChannelPreference, String> {

    List<UserChannelPreference> findByUserId(String userId);

    Optional<UserChannelPreference> findByUserIdAndChannel(String userId, NotificationChannel channel);
}
