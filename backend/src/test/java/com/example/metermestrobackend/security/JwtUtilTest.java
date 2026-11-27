package com.example.metermestrobackend.security;

import com.example.metermestrobackend.model.User;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;

/** Guards the jjwt 0.11 -> 0.13 API migration: same algorithm, same claims, same validation rules. */
class JwtUtilTest {

    private static final String SECRET = "test-secret-that-is-long-enough-for-hs256-signing-0123456789";

    private JwtUtil jwtUtil;

    @BeforeEach
    void setUp() {
        jwtUtil = newUtil(SECRET, 60_000);
    }

    @Test
    void roundTripsSubjectTenantAndRole() {
        String token = jwtUtil.generateToken(user("admin@soca.test", User.Role.SOCIETY_ADMIN, "society-1"));

        assertEquals("admin@soca.test", jwtUtil.extractUsername(token));
        assertEquals("society-1", jwtUtil.extractSocietyId(token));
        assertEquals("SOCIETY_ADMIN", jwtUtil.extractRole(token));
        assertTrue(jwtUtil.validateToken(token, user("admin@soca.test", User.Role.SOCIETY_ADMIN, "society-1")));
        assertFalse(jwtUtil.validateToken(token, user("someone@else.test", User.Role.STAFF, "society-1")));
    }

    @Test
    void keepsTheHs256HeaderFromBeforeTheMigration() {
        String token = jwtUtil.generateToken(user("x@y.test", User.Role.STAFF, "s"));
        String header = new String(Base64.getUrlDecoder().decode(token.split("\\.")[0]), StandardCharsets.UTF_8);
        assertTrue(header.contains("\"alg\":\"HS256\""), header);
    }

    @Test
    void superAdminTokenHasNoTenant() {
        String token = jwtUtil.generateToken(user("super@platform.test", User.Role.SUPER_ADMIN, null));
        assertNull(jwtUtil.extractSocietyId(token));
        assertEquals("SUPER_ADMIN", jwtUtil.extractRole(token));
    }

    @Test
    void rejectsTokensSignedWithAnotherKey() {
        String foreign = Jwts.builder()
                .subject("x@y.test")
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor("another-secret-that-is-also-long-enough-for-hs256!!".getBytes(StandardCharsets.UTF_8)), Jwts.SIG.HS256)
                .compact();
        assertThrows(SignatureException.class, () -> jwtUtil.extractUsername(foreign));
    }

    @Test
    void rejectsExpiredTokens() {
        JwtUtil shortLived = newUtil(SECRET, -1_000);
        String expired = shortLived.generateToken(user("x@y.test", User.Role.RESIDENT, "s"));
        assertThrows(ExpiredJwtException.class, () -> jwtUtil.extractUsername(expired));
    }

    private static JwtUtil newUtil(String secret, long expirationMs) {
        JwtUtil util = new JwtUtil();
        ReflectionTestUtils.setField(util, "secret", secret);
        ReflectionTestUtils.setField(util, "expiration", expirationMs);
        util.init();
        return util;
    }

    private static User user(String email, User.Role role, String societyId) {
        User u = new User();
        u.setEmail(email);
        u.setName("Test");
        u.setPassword("x");
        u.setRole(role);
        u.setStatus(User.Status.ACTIVE);
        u.setSocietyId(societyId);
        return u;
    }
}
