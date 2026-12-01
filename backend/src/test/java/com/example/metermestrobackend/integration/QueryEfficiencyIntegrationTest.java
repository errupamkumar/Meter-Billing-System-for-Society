package com.example.metermestrobackend.integration;

import com.example.metermestrobackend.model.User;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpEntity;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Performance regressions (2026-12 speed fix): list screens must not run one SQL query per row (N+1).
 * The number of statements for the unit lookup and the residents list must stay the same when the
 * society grows from 3 to 6 units. Also checks the batched code returns exactly what the per-row code
 * did, and that a missing request parameter is a 400, not a 500.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@AutoConfigureTestRestTemplate
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class QueryEfficiencyIntegrationTest extends ApiTestSupport {

    @Autowired private EntityManagerFactory emf;

    private String society;
    private String admin;
    private String buildingId;
    private String ownerId;
    private int extra;

    @BeforeAll
    void seed() {
        society = complex("Perf Society", company("Perf Co"));
        user("Perf Admin", "perf-admin@test.local", User.Role.SOCIETY_ADMIN, society);
        ownerId = user("Perf Owner", "perf-owner@test.local", User.Role.RESIDENT, society);
        String tenantId = user("Perf Tenant", "perf-tenant@test.local", User.Role.RESIDENT, society);
        String soloTenantId = user("Perf Solo Tenant", "perf-solo@test.local", User.Role.RESIDENT, society);
        user("Perf Unlinked", "perf-unlinked@test.local", User.Role.RESIDENT, society);
        admin = login("perf-admin@test.local");
        buildingId = (String) call(admin, HttpMethod.POST, "/api/buildings",
                Map.of("name", "Perf Tower", "type", "Flats", "housingComplexId", society, "meterCapacityWatts", 2000), HttpStatus.CREATED).get("id");
        // The tenant is linked first, so "owner first" is a real rule here, not an accident of order.
        unitIn(admin, buildingId, "P-101", "1000", new java.util.LinkedHashMap<>(Map.of(tenantId, "TENANT")));
        call(admin, HttpMethod.POST, "/api/units/" + unitByNumber("P-101") + "/residents/" + ownerId + "?relationshipType=OWNER", null, HttpStatus.OK);
        unitIn(admin, buildingId, "P-102", "900", Map.of(soloTenantId, "TENANT"));
        unitIn(admin, buildingId, "P-103", "800", Map.of());
    }

    private String unitByNumber(String number) {
        return callList(admin, "/api/lookup/units").stream().filter(u -> number.equals(u.get("number"))).findFirst()
                .map(u -> (String) u.get("id")).orElseThrow();
    }

    /** SQL statements Hibernate prepared while running one GET. */
    private long statements(String path) {
        Statistics stats = emf.unwrap(SessionFactory.class).getStatistics();
        stats.clear();
        ResponseEntity<String> r = rest.exchange(url(path), HttpMethod.GET, new HttpEntity<>(auth(admin)), String.class);
        assertEquals(HttpStatus.OK, r.getStatusCode(), path + " → " + r.getBody());
        return stats.getPrepareStatementCount();
    }

    private void addUnitsWithResidents(int n) {
        for (int i = 0; i < n; i++) {
            extra++;
            String resident = user("Perf Extra " + extra, "perf-extra-" + extra + "@test.local", User.Role.RESIDENT, society);
            unitIn(admin, buildingId, "P-2" + String.format("%02d", extra), "700", Map.of(resident, "OWNER"));
        }
    }

    @Test
    @Order(1)
    void unitLookupNamesTheOwnerFirstThenAnyResidentThenVacant() {
        Map<String, Object> names = callList(admin, "/api/lookup/units").stream()
                .collect(Collectors.toMap(u -> (String) u.get("number"), u -> u.get("residentName")));
        assertEquals("Perf Owner", names.get("P-101"));
        assertEquals("Perf Solo Tenant", names.get("P-102"));
        assertEquals("Vacant", names.get("P-103"));
    }

    @Test
    @Order(2)
    void residentsListKeepsUnitDetailsAndUnlinkedResidents() {
        List<Map<String, Object>> residents = callList(admin, "/api/residents");
        Map<String, Map<String, Object>> byEmail = residents.stream().collect(Collectors.toMap(r -> (String) r.get("email"), r -> r));
        assertEquals("P-101", byEmail.get("perf-owner@test.local").get("unitNumber"));
        assertEquals("OWNER", byEmail.get("perf-owner@test.local").get("relationshipType"));
        assertEquals("Perf Tower", byEmail.get("perf-owner@test.local").get("buildingName"));
        assertEquals("Perf Society", byEmail.get("perf-owner@test.local").get("complexName"));
        assertEquals("P-102", byEmail.get("perf-solo@test.local").get("unitNumber"));
        assertNull(byEmail.get("perf-unlinked@test.local").get("unitNumber"), "a resident without a unit is still listed");
        assertEquals(residents.size(), byEmail.size(), "each resident listed once");
    }

    @Test
    @Order(3)
    void listScreensRunTheSameNumberOfQueriesAsTheSocietyGrows() {
        long lookupBefore = statements("/api/lookup/units");
        long residentsBefore = statements("/api/residents");
        long unitsBefore = statements("/api/units");
        assertTrue(lookupBefore > 0 && residentsBefore > 0, "Hibernate statistics must be on for this test to mean anything");
        addUnitsWithResidents(3);
        long lookupAfter = statements("/api/lookup/units");
        long residentsAfter = statements("/api/residents");
        long unitsAfter = statements("/api/units");
        assertEquals(lookupBefore, lookupAfter, "/api/lookup/units ran more queries with more units (N+1)");
        assertEquals(residentsBefore, residentsAfter, "/api/residents ran more queries with more residents (N+1)");
        assertEquals(unitsBefore, unitsAfter, "/api/units ran more queries with more units (N+1)");
    }

    @Test
    @Order(4)
    void aMissingRequiredParameterIsABadRequestNotAServerError() {
        ResponseEntity<String> r = rest.exchange(url("/api/finance/reports/trial-balance"), HttpMethod.GET, new HttpEntity<>(auth(admin)), String.class);
        assertEquals(HttpStatus.BAD_REQUEST, r.getStatusCode(), r.getBody());
        assertTrue(String.valueOf(parse(r.getBody()).get("message")).contains("asOf"), r.getBody());
    }
}
