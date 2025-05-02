package com.example.metermestrobackend.config;

import com.example.metermestrobackend.security.JwtRequestFilter;
import com.example.metermestrobackend.service.UserDetailsServiceImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Arrays;
import java.util.List;

import static org.springframework.security.config.Customizer.withDefaults;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

    @Autowired
    private UserDetailsServiceImpl userDetailsService;

    @Autowired
    private JwtRequestFilter jwtRequestFilter;

    // No need for PasswordEncoder bean here if it's in its own config class

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        log.info("Configuring Security Filter Chain...");
        http
            .cors(withDefaults()) // Enable CORS using the corsConfigurationSource bean
            .csrf(AbstractHttpConfigurer::disable) // Disable CSRF for stateless JWT-based APIs
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)) // Use stateless sessions for JWT
            .authorizeHttpRequests(auth -> auth
                // Permit OPTIONS requests globally for CORS preflight
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll() // Allow login requests
                .requestMatchers("/api/**").authenticated() // Secure all other API endpoints under /api/
                .anyRequest().permitAll() // Allow other requests (like frontend static files) - adjust if needed
            )
            // Add the JWT filter before the standard UsernamePasswordAuthenticationFilter
            .addFilterBefore(jwtRequestFilter, UsernamePasswordAuthenticationFilter.class);

        log.info("Security Filter Chain configured.");
        return http.build();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authenticationConfiguration) throws Exception {
        return authenticationConfiguration.getAuthenticationManager();
    }

    // Bean to configure CORS settings
    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        log.info("Creating CORS Configuration Source Bean...");
        CorsConfiguration configuration = new CorsConfiguration();
        // Define allowed origins
        List<String> allowedOrigins = Arrays.asList(
            "http://localhost:9002",       // Next.js default dev port
            "https://*.cloudworkstations.dev" // Cloud Workstations domain pattern
            // Add your production frontend URL here when deploying
            // "https://your-production-domain.com"
        );
        log.info("CORS Allowed Origins: {}", allowedOrigins);
        configuration.setAllowedOrigins(allowedOrigins);

        // Explicitly list allowed methods, including OPTIONS
        List<String> allowedMethods = Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS");
        log.info("CORS Allowed Methods: {}", allowedMethods);
        configuration.setAllowedMethods(allowedMethods);

        // Explicitly list allowed headers
        List<String> allowedHeaders = Arrays.asList("Authorization", "Cache-Control", "Content-Type", "Accept", "Origin", "X-Requested-With");
        log.info("CORS Allowed Headers: {}", allowedHeaders);
        configuration.setAllowedHeaders(allowedHeaders);

        // Allow credentials (important for Authorization header with JWT)
        configuration.setAllowCredentials(true);
        log.info("CORS Allow Credentials: {}", configuration.getAllowCredentials());

        // You might want to set maxAge for preflight requests caching
        // configuration.setMaxAge(3600L); // e.g., 1 hour
        // log.info("CORS Max Age: {}", configuration.getMaxAge());

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration); // Apply CORS to all paths
        log.info("CORS configuration registered for '/**'");
        return source;
    }
}
