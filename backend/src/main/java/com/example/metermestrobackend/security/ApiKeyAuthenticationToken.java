
package com.example.metermestrobackend.security;

import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;

import java.util.Collection;

public class ApiKeyAuthenticationToken extends AbstractAuthenticationToken {

    private final String apiKeyId;
    private final String apiKeyPrefix;

    public ApiKeyAuthenticationToken(String apiKeyId, String apiKeyPrefix, Collection<? extends GrantedAuthority> authorities) {
        super(authorities);
        this.apiKeyId = apiKeyId;
        this.apiKeyPrefix = apiKeyPrefix;
        setAuthenticated(true);
    }

    @Override
    public Object getCredentials() {
        return null; // API key itself is the credential, but not stored here after authentication
    }

    @Override
    public Object getPrincipal() {
        return apiKeyPrefix + " (ID: " + apiKeyId + ")"; // Principal can be the key prefix or ID
    }

    public String getApiKeyId() {
        return apiKeyId;
    }

    public String getApiKeyPrefix() {
        return apiKeyPrefix;
    }
}
