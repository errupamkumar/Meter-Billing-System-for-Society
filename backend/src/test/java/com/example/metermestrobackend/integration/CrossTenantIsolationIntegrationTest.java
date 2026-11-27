package com.example.metermestrobackend.integration;

import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.HousingComplexRepository;
import com.example.metermestrobackend.repository.RealEstateCompanyRepository;
import com.example.metermestrobackend.repository.UserRepository;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * End-to-end web-layer proof of tenant isolation: two societies are seeded, each society admin
 * logs in over real HTTP, and {@code GET /api/users} must return only that admin's society — the
 * Hibernate tenant filter (enabled by the MVC interceptor from the JWT) does the scoping.
 *
 * <p>Runs the full app on a random port against the test database (H2 in SQL Server mode, see
 * src/test/resources/application.properties; override DB_URL to run against a real SQL Server). Self-contained data
 * (unique "itest-" ids/emails), cleaned up afterwards.</p>
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureTestRestTemplate // Spring Boot 4: TestRestTemplate is opt-in
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class CrossTenantIsolationIntegrationTest {

    private static final String PW = "password";
    private static final String A_ADMIN = "itest-a-admin@test.local";
    private static final String A_RES = "itest-a-res@test.local";
    private static final String B_ADMIN = "itest-b-admin@test.local";

    @LocalServerPort
    private int port;

    @Autowired private TestRestTemplate rest;
    @Autowired private UserRepository userRepository;
    @Autowired private HousingComplexRepository complexRepository;
    @Autowired private RealEstateCompanyRepository companyRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private String companyId;
    private String societyAId;
    private String societyBId;

    @BeforeAll
    void seed() {
        // Defensive: remove any leftovers from a previous interrupted run (emails are unique).
        for (String email : List.of(A_ADMIN, A_RES, B_ADMIN)) {
            userRepository.findByEmail(email).ifPresent(userRepository::delete);
        }

        RealEstateCompany company = new RealEstateCompany();
        company.setName("ITest Co");
        company = companyRepository.save(company);
        companyId = company.getId();

        societyAId = saveComplex("ITest Society A", company);
        societyBId = saveComplex("ITest Society B", company);

        saveUser("ITest A Admin", A_ADMIN, User.Role.SOCIETY_ADMIN, societyAId);
        saveUser("ITest A Resident", A_RES, User.Role.RESIDENT, societyAId);
        saveUser("ITest B Admin", B_ADMIN, User.Role.SOCIETY_ADMIN, societyBId);
    }

    @AfterAll
    void cleanup() {
        userRepository.findByEmail(A_ADMIN).ifPresent(userRepository::delete);
        userRepository.findByEmail(A_RES).ifPresent(userRepository::delete);
        userRepository.findByEmail(B_ADMIN).ifPresent(userRepository::delete);
        complexRepository.findById(societyAId).ifPresent(complexRepository::delete);
        complexRepository.findById(societyBId).ifPresent(complexRepository::delete);
        companyRepository.findById(companyId).ifPresent(companyRepository::delete);
    }

    @Test
    void societyAdminSeesOnlyOwnSocietyUsers() {
        List<String> aEmails = listUserEmails(login(A_ADMIN));
        assertTrue(aEmails.contains(A_ADMIN), "A admin should see itself");
        assertTrue(aEmails.contains(A_RES), "A admin should see its resident");
        assertFalse(aEmails.contains(B_ADMIN), "A admin must NOT see society B's admin");

        List<String> bEmails = listUserEmails(login(B_ADMIN));
        assertTrue(bEmails.contains(B_ADMIN), "B admin should see itself");
        assertFalse(bEmails.contains(A_ADMIN), "B admin must NOT see society A's admin");
        assertFalse(bEmails.contains(A_RES), "B admin must NOT see society A's resident");
    }

    // --- helpers ---

    private String saveComplex(String name, RealEstateCompany company) {
        HousingComplex c = new HousingComplex();
        c.setName(name);
        c.setAddress("Test");
        c.setRealEstateCompany(company);
        return complexRepository.save(c).getId();
    }

    private void saveUser(String name, String email, User.Role role, String societyId) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPassword(passwordEncoder.encode(PW));
        u.setRole(role);
        u.setStatus(User.Status.ACTIVE);
        u.setSocietyId(societyId);
        userRepository.save(u);
    }

    private String login(String email) {
        ResponseEntity<Map<String, Object>> resp = rest.exchange(
                url("/api/auth/login"), HttpMethod.POST,
                new HttpEntity<>(Map.of("email", email, "password", PW), jsonHeaders()),
                new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, resp.getStatusCode(), "login should succeed for " + email);
        Object token = resp.getBody().get("token");
        assertNotNull(token, "login should return a token");
        return token.toString();
    }

    private List<String> listUserEmails(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        ResponseEntity<List<Map<String, Object>>> resp = rest.exchange(
                url("/api/users"), HttpMethod.GET, new HttpEntity<>(headers),
                new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, resp.getStatusCode());
        return resp.getBody().stream().map(m -> String.valueOf(m.get("email"))).toList();
    }

    private HttpHeaders jsonHeaders() {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        return h;
    }

    private String url(String path) {
        return "http://localhost:" + port + path;
    }
}
