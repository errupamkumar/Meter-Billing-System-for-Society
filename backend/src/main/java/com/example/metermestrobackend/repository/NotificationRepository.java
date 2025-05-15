package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, String> {
    // Custom query methods can be added here if needed
}
