
package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.ApiKeyDetailsDto;
import com.example.metermestrobackend.dto.CreateApiKeyRequestDto;
import com.example.metermestrobackend.dto.CreateApiKeyResponseDto;
import com.example.metermestrobackend.mapper.ApiKeyMapper;
import com.example.metermestrobackend.model.ApiKey;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.ApiKeyRepository;
import com.example.metermestrobackend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

@Service
public class ApiKeyService {

    private static final Logger log = LoggerFactory.getLogger(ApiKeyService.class);
    private static final String DEFAULT_KEY_PREFIX = "mm_sk_"; // MeterMaestro Secret Key
    private static final int SECRET_TOKEN_LENGTH = 32; // Length of the random part of the key

    @Autowired
    private ApiKeyRepository apiKeyRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ApiKeyMapper apiKeyMapper;

    private String generateSecretToken() {
        SecureRandom random = new SecureRandom();
        byte[] bytes = new byte[SECRET_TOKEN_LENGTH];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    @Transactional
    public CreateApiKeyResponseDto createApiKey(CreateApiKeyRequestDto requestDto, String creatingUserEmail) {
        User creatingUser = userRepository.findByEmail(creatingUserEmail)
                .orElseThrow(() -> new EntityNotFoundException("User creating the API key not found: " + creatingUserEmail));

        String secretToken = generateSecretToken();
        String fullApiKeyToUser = DEFAULT_KEY_PREFIX + secretToken;
        String hashedKey = passwordEncoder.encode(fullApiKeyToUser);

        ApiKey apiKey = new ApiKey();
        apiKey.setName(requestDto.getName());
        apiKey.setKeyPrefix(DEFAULT_KEY_PREFIX); // Store the prefix part
        apiKey.setHashedKey(hashedKey);
        apiKey.setScopes(requestDto.getScopes());
        apiKey.setUser(creatingUser); // The user who owns/created this key
        apiKey.setActive(true);
        apiKey.setCreatedAt(LocalDateTime.now());
        // apiKey.setExpiresAt(...); // Set if expiry is implemented

        ApiKey savedApiKey = apiKeyRepository.save(apiKey);
        log.info("API Key created with ID: {} for user: {}", savedApiKey.getId(), creatingUserEmail);

        return new CreateApiKeyResponseDto(fullApiKeyToUser, apiKeyMapper.toDto(savedApiKey));
    }

    @Transactional(readOnly = true)
    public Optional<ApiKey> findAndValidateApiKey(String providedFullKey) {
        if (providedFullKey == null || !providedFullKey.startsWith(DEFAULT_KEY_PREFIX)) {
            return Optional.empty();
        }

        // This approach requires iterating and checking hashes.
        // For high-traffic systems, a more direct lookup (e.g., via a non-secret part of the key) is better.
        // However, for moderate use, this is secure.
        List<ApiKey> candidateKeys = apiKeyRepository.findByKeyPrefixAndIsActiveTrue(DEFAULT_KEY_PREFIX);

        for (ApiKey candidate : candidateKeys) {
            if (passwordEncoder.matches(providedFullKey, candidate.getHashedKey())) {
                candidate.setLastUsedAt(LocalDateTime.now());
                apiKeyRepository.save(candidate); // Update last used time
                log.debug("API Key validated successfully: prefix {}, for key ID {}", candidate.getKeyPrefix(), candidate.getId());
                return Optional.of(candidate);
            }
        }
        log.warn("API Key validation failed for provided key starting with prefix {}", DEFAULT_KEY_PREFIX);
        return Optional.empty();
    }

    @Transactional(readOnly = true)
    public List<ApiKeyDetailsDto> getApiKeysForUser(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + userEmail));
        List<ApiKey> apiKeys = apiKeyRepository.findByUserId(user.getId());
        return apiKeyMapper.toDto(apiKeys);
    }

    @Transactional
    public boolean revokeApiKey(String apiKeyId, String revokingUserEmail) {
        User revokingUser = userRepository.findByEmail(revokingUserEmail)
                .orElseThrow(() -> new EntityNotFoundException("User revoking API key not found: " + revokingUserEmail));

        Optional<ApiKey> apiKeyOpt = apiKeyRepository.findById(apiKeyId);
        if (apiKeyOpt.isPresent()) {
            ApiKey apiKey = apiKeyOpt.get();
            // Ensure user has permission to revoke this key (e.g., is owner or admin)
            if (!apiKey.getUser().getId().equals(revokingUser.getId()) && revokingUser.getRole() != User.Role.ADMIN) {
                log.warn("User {} attempted to revoke API key {} without permission.", revokingUserEmail, apiKeyId);
                throw new SecurityException("User does not have permission to revoke this API key.");
            }
            apiKey.setActive(false);
            apiKeyRepository.save(apiKey);
            log.info("API Key ID: {} revoked by user: {}", apiKeyId, revokingUserEmail);
            return true;
        }
        log.warn("API Key ID: {} not found for revocation.", apiKeyId);
        return false;
    }
}
