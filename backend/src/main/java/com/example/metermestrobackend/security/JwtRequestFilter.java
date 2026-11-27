package com.example.metermestrobackend.security;

import com.example.metermestrobackend.scheduler.SseHeartbeatScheduler;
import com.example.metermestrobackend.service.UserDetailsServiceImpl;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.security.SignatureException;
import io.jsonwebtoken.UnsupportedJwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtRequestFilter extends OncePerRequestFilter {
    private static final Logger logger = LoggerFactory.getLogger(JwtRequestFilter.class);

    @Autowired
    private UserDetailsServiceImpl userDetailsService;

    @Autowired
    private JwtUtil jwtUtil;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        final String authorizationHeader = request.getHeader("Authorization");
        String username = null;
        String jwt = null;

        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            jwt = authorizationHeader.substring(7);
            if (logger.isTraceEnabled()) {
                logger.trace("JWT Token extracted from Authorization header.");
            }
        } else if (request.getRequestURI().equals("/api/notifications/stream") && request.getParameter("token") != null) {
            jwt = request.getParameter("token");
            if (logger.isTraceEnabled()) {
                logger.trace("JWT Token for SSE stream extracted from query parameter.");
            }
        }


        if (jwt != null) { // Process if JWT is found either from header or query param
            try {
                username = jwtUtil.extractUsername(jwt);
            } catch (ExpiredJwtException e) {
                logger.warn("JWT Token has expired: {}",e);
            } catch (UnsupportedJwtException | MalformedJwtException | SignatureException | IllegalArgumentException e) {
                logger.error("Unable to parse or validate JWT Token: {}",e);
            } catch (Exception e) {
                logger.error("Unexpected error processing JWT token: {}",e);
            }
        } else {
            // Only log if it's not an OPTIONS request and not the login/SSE stream (if token is expected elsewhere)
            if (!request.getMethod().equalsIgnoreCase("OPTIONS") &&
                    !request.getRequestURI().equals("/api/auth/login") &&
                    !request.getRequestURI().equals("/api/notifications/stream")) { // SSE stream logs its own token source
                if (logger.isTraceEnabled()) { // Reduce noise, log only if trace is enabled for missing tokens
                    logger.trace("No JWT Token found in request to {}", request.getRequestURI());
                }
            }
        }


        // Once we get the token validate it.
        if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            UserDetails userDetails = this.userDetailsService.loadUserByUsername(username);

            try {
                if (jwtUtil.validateToken(jwt, userDetails)) {
                    UsernamePasswordAuthenticationToken usernamePasswordAuthenticationToken = new UsernamePasswordAuthenticationToken(
                            userDetails, null, userDetails.getAuthorities());
                    usernamePasswordAuthenticationToken
                            .setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(usernamePasswordAuthenticationToken);
                    // Populate the tenant context for this request from the validated token.
                    TenantContext.setSocietyId(jwtUtil.extractSocietyId(jwt));
                    TenantContext.setRole(jwtUtil.extractRole(jwt));
                    if (logger.isTraceEnabled()) {
                        logger.trace("JWT Token validated and security context populated for user: {}", username);
                    }
                }
            } catch (ExpiredJwtException e) {
                logger.warn("JWT Token validation failed for user {}: Expired - {}", username, e.getMessage());
                SecurityContextHolder.clearContext();
            } catch (Exception e) {
                logger.error("JWT Token validation failed for user {}: {}", username, e.getMessage(), e);
                SecurityContextHolder.clearContext();
            }
        }
        try {
            chain.doFilter(request, response);
        } finally {
            // Always clear thread-local tenant state so it never leaks to a pooled thread's next request.
            TenantContext.clear();
        }
    }
}
