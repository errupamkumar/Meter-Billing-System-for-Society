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
 * A community social channel (announcement board, discussion forum, interest group) that
 * residents of a society can post to. Tenant-scoped: each society has its own channels.
 */
@Entity
@Table(name = "channel")
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Channel implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(nullable = false)
    private String name;

    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ChannelType type = ChannelType.DISCUSSION;

    @Column(name = "created_by_user_id")
    private String createdByUserId;

    @CreationTimestamp
    private LocalDateTime createdAt;

    public enum ChannelType {
        ANNOUNCEMENT, DISCUSSION, INTEREST_GROUP
    }
}
