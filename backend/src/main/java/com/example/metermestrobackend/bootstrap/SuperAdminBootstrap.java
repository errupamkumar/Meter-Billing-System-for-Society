package com.example.metermestrobackend.bootstrap;

import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the platform {@code SUPER_ADMIN} on an empty database so a fresh environment can onboard
 * its first society through {@code POST /api/platform/societies}.
 *
 * <p>Off by default. Enable with {@code app.bootstrap.super-admin.enabled=true} (the {@code demo}
 * profile does this). It only ever inserts the account when no user with that email exists, so it is
 * safe to leave enabled across restarts. It never changes an existing user.</p>
 */
@Component
@ConditionalOnProperty(name = "app.bootstrap.super-admin.enabled", havingValue = "true")
public class SuperAdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SuperAdminBootstrap.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;
    private final String name;

    public SuperAdminBootstrap(UserRepository userRepository,
                               PasswordEncoder passwordEncoder,
                               @Value("${app.bootstrap.super-admin.email}") String email,
                               @Value("${app.bootstrap.super-admin.password}") String password,
                               @Value("${app.bootstrap.super-admin.name:Platform Admin}") String name) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
        this.name = name;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByEmail(email)) {
            log.info("[bootstrap] super-admin {} already exists; nothing to do", email);
            return;
        }
        User admin = new User();
        admin.setName(name);
        admin.setEmail(email);
        admin.setPassword(passwordEncoder.encode(password));
        admin.setRole(User.Role.SUPER_ADMIN);
        admin.setStatus(User.Status.ACTIVE);
        admin.setSocietyId(null); // platform-level, cross-tenant
        userRepository.save(admin);
        log.info("[bootstrap] created super-admin {}", email);
    }
}
