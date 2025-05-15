
package com.example.metermestrobackend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateApiKeyResponseDto {
    private String fullApiKey; // The actual API key, shown only once
    private ApiKeyDetailsDto apiKeyDetails; // Details of the created key
}
