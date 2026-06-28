package com.example.metermestrobackend.security;

import com.example.metermestrobackend.model.User;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** Helpers for reading the currently authenticated user from the security context. */
public final class SecurityUtils {

    private SecurityUtils() {
    }

    /** The authenticated {@link User}, or null if the request is unauthenticated. */
    public static User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof User user) {
            return user;
        }
        return null;
    }

    /** The authenticated user's id, or null if unauthenticated. */
    public static String getCurrentUserId() {
        User user = getCurrentUser();
        return user == null ? null : user.getId();
    }
}
