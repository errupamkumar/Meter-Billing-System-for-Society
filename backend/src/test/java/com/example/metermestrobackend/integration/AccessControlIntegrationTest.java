package com.example.metermestrobackend.integration;

import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.model.User;
import org.junit.jupiter.api.*;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.time.LocalDate;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Security regression suite for the gaps found in the November 2026 audit: endpoints that any
 * signed-in user could call, residents reading other units' records, records of another society
 * opened by ID, other members' posts and bookings, and unlimited password guessing.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureTestRestTemplate
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class AccessControlIntegrationTest extends ApiTestSupport {

    private static final String ADMIN = "sec-admin@test.local", RES = "sec-res@test.local", RES2 = "sec-res2@test.local",
            ACCOUNTANT = "sec-acct@test.local", ADMIN_B = "sec-admin-b@test.local", LOCKED = "sec-locked@test.local";

    private String society, resId, res2Id, unit, unit2, bill2;

    @BeforeAll
    void seed() {
        RealEstateCompany c = company("Sec Co");
        society = complex("Sec Society", c);
        String societyB = complex("Sec Society B", c);
        user("Sec Admin", ADMIN, User.Role.SOCIETY_ADMIN, society);
        resId = user("Sec Resident", RES, User.Role.RESIDENT, society);
        res2Id = user("Sec Neighbour", RES2, User.Role.RESIDENT, society);
        user("Sec Accountant", ACCOUNTANT, User.Role.ACCOUNTANT, society);
        user("Sec Admin B", ADMIN_B, User.Role.SOCIETY_ADMIN, societyB);
        user("Locked Out", LOCKED, User.Role.RESIDENT, society);

        String admin = login(ADMIN);
        unit = unit(admin, society, "Sec Block", "S-1", "500.00", Map.of(resId, "OWNER"));
        unit2 = unit(admin, society, "Sec Block 2", "S-2", "500.00", Map.of(res2Id, "OWNER"));
        head(admin, society, "Maintenance", "1000", "FIXED_AMOUNT", "MONTHLY", "ALL", null, 10);
        generate(admin, unit, 2026, 9);
        bill2 = (String) generate(admin, unit2, 2026, 9).get("id");
    }

    @Test @Order(1)
    void residentsCannotUseOfficeOrConfigurationEndpoints() {
        String res = login(RES);
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.POST, "/api/billing/generate?unitId=" + unit + "&year=2026&month=9", null));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/billing/eligible-units?year=2026&month=9", null));
        Map<String, Object> settings = call(res, HttpMethod.GET, "/api/settings/global", null, HttpStatus.OK);
        settings.put("lateFeePercentage", 0);
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.PUT, "/api/settings/global", settings));
        assertEquals(HttpStatus.BAD_REQUEST, status(login(ADMIN), HttpMethod.PUT, "/api/settings/global", "{not json"), "malformed body is a 400, not a 500");
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.POST, "/api/companies", Map.of("name", "Evil Co")));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/companies", null));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.POST, "/api/housing-complexes", Map.of("name", "Evil", "address", "x")));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/lookup/units", null));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/meters", null));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/meter-readings/search", null));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.POST, "/api/monthly-billing/generate-for-complex",
                Map.of("complexId", society, "billYear", 2026, "billMonth", 9, "selectedBillItemConfigIds", java.util.List.of("any"))));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.POST, "/api/notifications", Map.of("title", "Spam", "message", "spam", "targetType", "USER", "targetUserId", res2Id)));
        assertEquals(HttpStatus.OK, status(res, HttpMethod.GET, "/api/settings/global", null), "residents may still read the rules");
        assertEquals(HttpStatus.OK, status(res, HttpMethod.GET, "/api/billing/my-bills", null));
    }

    @Test @Order(2)
    void residentsSeeOnlyTheirOwnUnit() {
        String res = login(RES);
        String from = LocalDate.of(2026, 1, 1).toString(), to = LocalDate.of(2026, 12, 31).toString();
        assertEquals(HttpStatus.OK, status(res, HttpMethod.GET, "/api/ledger?userId=" + resId + "&unitId=" + unit + "&fromDate=" + from + "&toDate=" + to, null));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/ledger?userId=" + res2Id + "&unitId=" + unit2 + "&fromDate=" + from + "&toDate=" + to, null),
                "another member's statement");
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/ledger?userId=" + resId + "&unitId=" + unit2 + "&fromDate=" + from + "&toDate=" + to, null),
                "own user id with someone else's unit");
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/billing/" + bill2, null));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/billing/unit/" + unit2, null));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/payments/bill/" + bill2, null));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/payments/user/" + res2Id, null));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.POST, "/api/payments/order", Map.of("billId", bill2)));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.GET, "/api/meters/unit/" + unit2, null));
    }

    @Test @Order(3)
    void financeRolesWorkWithoutBeingAdmins() {
        String acct = login(ACCOUNTANT);
        assertEquals(HttpStatus.OK, status(acct, HttpMethod.GET, "/api/billing/eligible-units?year=2026&month=9", null));
        assertEquals(HttpStatus.OK, status(acct, HttpMethod.GET, "/api/billing/" + bill2, null));
        assertEquals(HttpStatus.OK, status(acct, HttpMethod.GET, "/api/units", null));
        assertEquals(HttpStatus.OK, status(acct, HttpMethod.GET, "/api/payments", null));
        assertEquals(HttpStatus.OK, status(acct, HttpMethod.POST, "/api/billing/generate?unitId=" + unit2 + "&year=2026&month=9", null),
                "regenerating a bill is idempotent");
        // Accountants are not property managers.
        assertEquals(HttpStatus.FORBIDDEN, status(acct, HttpMethod.POST, "/api/units", Map.of("number", "X", "buildingId", "x", "areaSqFt", "1")));
        assertEquals(HttpStatus.FORBIDDEN, status(acct, HttpMethod.POST, "/api/companies", Map.of("name", "Acct Co")));
    }

    @Test @Order(4)
    void anotherSocietysRecordsCannotBeOpenedById() {
        String adminB = login(ADMIN_B);
        // Answered as "not found", so another society's record ids are not even confirmed to exist.
        assertEquals(HttpStatus.NOT_FOUND, status(adminB, HttpMethod.GET, "/api/billing/" + bill2, null));
        assertEquals(HttpStatus.NOT_FOUND, status(adminB, HttpMethod.GET, "/api/payments/bill/" + bill2, null));
        assertEquals(HttpStatus.NOT_FOUND, status(adminB, HttpMethod.GET, "/api/units/" + unit2, null));
        assertEquals(HttpStatus.NOT_FOUND, status(adminB, HttpMethod.POST, "/api/payments/record", Map.of("billId", bill2, "amountPaid", "1",
                "paymentDate", "2026-09-10T10:00:00", "paymentMode", "Cash")), "cannot pay into another society's bill");
    }

    @Test @Order(5)
    void membersCanOnlyChangeTheirOwnPosts() {
        String admin = login(ADMIN);
        String channel = (String) call(admin, HttpMethod.POST, "/api/channels", Map.of("name", "General", "description", "Chat"), HttpStatus.OK).get("id");
        String post = (String) call(login(RES2), HttpMethod.POST, "/api/posts", Map.of("channelId", channel, "body", "Lift is noisy"), HttpStatus.OK).get("id");

        String res = login(RES);
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.PUT, "/api/posts/" + post, Map.of("body", "edited by someone else")));
        assertEquals(HttpStatus.FORBIDDEN, status(res, HttpMethod.DELETE, "/api/posts/" + post, null));
        assertEquals(HttpStatus.OK, status(login(RES2), HttpMethod.PUT, "/api/posts/" + post, Map.of("body", "Lift is noisy at night")));
        assertEquals(HttpStatus.NO_CONTENT, status(admin, HttpMethod.DELETE, "/api/posts/" + post, null), "moderation by the office");
    }

    @Test @Order(6)
    void repeatedWrongPasswordsAreThrottled() throws Exception {
        HttpStatus last = null;
        for (int i = 0; i < 5; i++) {
            last = HttpStatus.valueOf(rest.exchange(url("/api/auth/login"), HttpMethod.POST,
                    new HttpEntity<>(Map.of("email", LOCKED, "password", "wrong-" + i)), String.class).getStatusCode().value());
            assertNotEquals(HttpStatus.OK, last);
        }
        // Plain JDK client: the test RestTemplate's HTTP client would honour Retry-After and wait out the lock.
        java.net.http.HttpResponse<String> blocked = java.net.http.HttpClient.newHttpClient().send(
                java.net.http.HttpRequest.newBuilder(java.net.URI.create(url("/api/auth/login")))
                        .header("Content-Type", "application/json")
                        .POST(java.net.http.HttpRequest.BodyPublishers.ofString("{\"email\":\"" + LOCKED + "\",\"password\":\"" + PW + "\"}"))
                        .build(),
                java.net.http.HttpResponse.BodyHandlers.ofString());
        assertEquals(429, blocked.statusCode(), "even the right password waits out the lock");
        assertTrue(blocked.headers().firstValue("Retry-After").isPresent());
        assertTrue(blocked.body().contains("Too many failed sign-in attempts"), blocked.body());
        assertEquals(HttpStatus.OK, rest.exchange(url("/api/auth/login"), HttpMethod.POST,
                new HttpEntity<>(Map.of("email", RES, "password", PW)), String.class).getStatusCode(), "other members are unaffected");
    }
}
