package com.example.metermestrobackend.dto;

import com.example.metermestrobackend.service.integration.IntegrationConfigDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.validator.constraints.URL; // For URL validation

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class SalesforceConfigDto implements IntegrationConfigDto {

    private String id; // Will be "singleton"

    @NotBlank(message = "Salesforce Client ID (Consumer Key) is required.")
    private String clientId;

    @NotBlank(message = "Salesforce Client Secret (Consumer Secret) is required.")
    private String clientSecret;

    @NotBlank(message = "Salesforce Instance URL is required.")
    @URL(message = "Instance URL must be a valid URL (e.g., https://yourdomain.my.salesforce.com).")
    private String instanceUrl;

    @NotNull(message = "isEnabled flag is required.")
    private Boolean isEnabled;

    private LocalDateTime lastValidatedAt;
}
