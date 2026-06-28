package com.example.metermestrobackend.model;

import com.example.metermestrobackend.service.notification.NotificationChannel;
import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

/**
 * A user's opt-in/out for a notification channel. Absence of a row means the channel is enabled
 * (notifications default on). Tenant-scoped.
 */
@Entity
@Table(name = "user_channel_preference", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"user_id", "channel"})
})
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class UserChannelPreference implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(name = "user_id", nullable = false)
    private String userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NotificationChannel channel;

    @Column(nullable = false)
    private boolean enabled = true;
}
