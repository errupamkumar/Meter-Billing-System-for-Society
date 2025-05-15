package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.Notification;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.model.UserNotificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserNotificationStatusRepository extends JpaRepository<UserNotificationStatus, String> {

    Optional<UserNotificationStatus> findByNotificationAndUser(Notification notification, User user);

    @Query("SELECT uns FROM UserNotificationStatus uns JOIN FETCH uns.notification n WHERE uns.user = :user")
    Page<UserNotificationStatus> findByUser(@Param("user") User user, Pageable pageable);


    long countByUserAndIsReadFalse(User user);

    @Modifying
    @Query("UPDATE UserNotificationStatus uns SET uns.isRead = true, uns.readAt = CURRENT_TIMESTAMP WHERE uns.user = :user AND uns.isRead = false")
    int markAllAsReadForUser(@Param("user") User user); // Changed to return int

    List<UserNotificationStatus> findByNotificationIdAndUserIdIn(String notificationId, List<String> userIds);
}
