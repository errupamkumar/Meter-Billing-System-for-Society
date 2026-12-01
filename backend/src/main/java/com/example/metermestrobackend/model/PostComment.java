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
 * A comment on a {@link Post}. Foreign keys are stored as plain ids (denormalized) to keep
 * the entity tenant-scopable and serialization-safe. Tenant-scoped.
 */
@Entity
@Table(name = "post_comment", indexes = @Index(name = "idx_post_comment_society", columnList = "society_id"))
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class PostComment implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(name = "post_id", nullable = false)
    private String postId;

    @Column(name = "author_user_id")
    private String authorUserId;

    @Column(nullable = false)
    private String body;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
