package com.example.metermestrobackend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "SalesforceConfig")
@Data
@NoArgsConstructor
public class SalesforceConfig {

    @Id
    private String id = "singleton"; // Assuming a single configuration entry

    @Column(nullable = false)
    private String clientId; // Salesforce Connected App Consumer Key

    @Column(nullable = false)
    private String clientSecret; // Salesforce ConnectedApp Consumer Secret

    @Column(nullable = false)
    private String instanceUrl; // e.g., https://yourdomain.my.salesforce.com

    @Column(nullable = false)
    private boolean isEnabled = false;

    private LocalDateTime lastValidatedAt;
}
