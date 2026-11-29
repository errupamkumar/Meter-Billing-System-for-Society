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

    /** Admin or staff of the society (or the platform owner): may act on other members' records. */
    public static boolean isOfficeRole() {
        User user = getCurrentUser();
        if (user == null || user.getRole() == null) return false;
        return switch (user.getRole()) {
            case SUPER_ADMIN, SOCIETY_ADMIN, ADMIN, STAFF -> true;
            default -> false;
        };
    }

    /** Throws 403 unless the signed-in user owns the record or holds an office role. */
    public static void requireOwnerOrOffice(String ownerUserId, String what) {
        String me = getCurrentUserId();
        if (isOfficeRole() || (me != null && me.equals(ownerUserId))) return;
        throw new org.springframework.security.access.AccessDeniedException("You can only change your own " + what + ".");
    }
}
