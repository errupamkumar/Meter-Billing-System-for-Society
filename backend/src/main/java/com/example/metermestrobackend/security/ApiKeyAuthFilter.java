
package com.example.metermestrobackend.security;

import com.example.metermestrobackend.model.ApiKey;
import com.example.metermestrobackend.service.ApiKeyService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List; // Import List
import java.util.Optional;
import java.util.stream.Collectors;

@Component
public class ApiKeyAuthFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(ApiKeyAuthFilter.class);
    public static final String API_KEY_HEADER = "X-API-Key"; // Made public static

    @Autowired
    private ApiKeyService apiKeyService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String providedKey = request.getHeader(API_KEY_HEADER);

        if (providedKey == null) {
            log.trace("No X-API-Key header found in request to {}", request.getRequestURI());
            filterChain.doFilter(request, response);
            return;
        }
        log.debug("X-API-Key header found, attempting API key authentication for request to {}", request.getRequestURI());


        try {
            Optional<ApiKey> apiKeyOptional = apiKeyService.findAndValidateApiKey(providedKey);

            if (apiKeyOptional.isPresent()) {
                ApiKey apiKey = apiKeyOptional.get();
                if (apiKey.isActive() && (apiKey.getExpiresAt() == null || apiKey.getExpiresAt().isAfter(java.time.LocalDateTime.now()))) {
                    List<SimpleGrantedAuthority> authorities = apiKey.getScopes().stream()
                            .map(scope -> new SimpleGrantedAuthority("SCOPE_" + scope.toUpperCase().replace(":", "_")))
                            .collect(Collectors.toList());
                    // Add a generic ROLE_API_USER if needed, or rely on SCOPEs
                    // authorities.add(new SimpleGrantedAuthority("ROLE_API_CLIENT"));


                    ApiKeyAuthenticationToken authentication = new ApiKeyAuthenticationToken(
                            apiKey.getId(),
                            apiKey.getKeyPrefix(),
                            authorities
                    );
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                    log.info("API Key authenticated successfully for key ID: {}, prefix: {}. URI: {}", apiKey.getId(), apiKey.getKeyPrefix(), request.getRequestURI());
                } else {
                    log.warn("API Key ID {} is inactive or expired. Access denied for URI: {}", apiKey.getId(), request.getRequestURI());
                    // Optionally send 403 Forbidden directly
                    // response.sendError(HttpServletResponse.SC_FORBIDDEN, "API Key inactive or expired");
                    // return;
                }
            } else {
                log.warn("Invalid API Key provided for URI: {}. Key prefix: {}", request.getRequestURI(), providedKey.substring(0, Math.min(providedKey.length(), 10)) + "...");
                // Optionally send 401 Unauthorized directly
                // response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid API Key");
                // return;
            }
        } catch (Exception e) {
            log.error("Error during API key authentication for URI: {}", request.getRequestURI(), e);
            // Optionally send 500 Internal Server Error
            // response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Error during API key authentication");
            // return;
        }

        filterChain.doFilter(request, response);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) throws ServletException {
        // Define paths that should bypass this filter, e.g., JWT authenticated paths or public paths.
        // For now, let's assume this filter runs for all. Or apply it to specific path patterns in SecurityConfig.
        String path = request.getRequestURI();
        // Example: Only apply to /api/v1/** paths
        // return !path.startsWith("/api/v1/");
        return false; // Apply to all paths for now, SecurityConfig will handle path matching.
    }
}
