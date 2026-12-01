package com.example.metermestrobackend.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Filter;

import java.time.LocalDateTime;

/**
 * A post made to a {@link Channel}. Foreign keys are stored as plain ids (denormalized) to keep
 * the entity tenant-scopable and serialization-safe. Tenant-scoped.
 */
@Entity
@Table(name = "post", indexes = @Index(name = "idx_post_society", columnList = "society_id"))
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Post implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(name = "channel_id", nullable = false)
    private String channelId;

    @Column(name = "author_user_id")
    private String authorUserId;

    @Column(length = 4000, nullable = false)
    private String body;

    private boolean pinned = false;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
