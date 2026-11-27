package com.example.metermestrobackend.integration;

import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.HousingComplexRepository;
import com.example.metermestrobackend.repository.RealEstateCompanyRepository;
import com.example.metermestrobackend.repository.UserRepository;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Post-migration regression test of the core money flow over real HTTP:
 * building -> unit -> resident -> bill item config -> bill generation -> payment -> ledger,
 * plus the endpoints added in the migration ({@code GET /api/payments}, {@code unitId} on the
 * resident dashboard) and their tenant isolation.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureTestRestTemplate
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class BillingPaymentFlowIntegrationTest {

    private static final String PW = "password";
    private static final String ADMIN_A = "flow-a-admin@test.local";
    private static final String RES_A = "flow-a-res@test.local";
    private static final String ADMIN_B = "flow-b-admin@test.local";

    @LocalServerPort private int port;
    @Autowired private TestRestTemplate rest;
    @Autowired private UserRepository userRepository;
    @Autowired private HousingComplexRepository complexRepository;
    @Autowired private RealEstateCompanyRepository companyRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private String societyA;
    private String residentId;
    private String unitId;
    private String billId;
    private final YearMonth period = YearMonth.now().minusMonths(1);

    @BeforeAll
    void seed() {
        RealEstateCompany company = new RealEstateCompany();
        company.setName("Flow Co");
        company = companyRepository.save(company);
        societyA = saveComplex("Flow Society A", company);
        String societyB = saveComplex("Flow Society B", company);
        saveUser("Flow A Admin", ADMIN_A, User.Role.SOCIETY_ADMIN, societyA);
        residentId = saveUser("Flow A Resident", RES_A, User.Role.RESIDENT, societyA);
        saveUser("Flow B Admin", ADMIN_B, User.Role.SOCIETY_ADMIN, societyB);
    }

    @Test
    @Order(1)
    void adminBuildsHierarchyAndGeneratesABill() {
        String admin = login(ADMIN_A);

        Map<String, Object> building = post(admin, "/api/buildings",
                Map.of("name", "Block A", "type", "Flats", "housingComplexId", societyA, "meterCapacityWatts", 2000),
                HttpStatus.CREATED);
        Map<String, Object> unit = post(admin, "/api/units",
                Map.of("number", "A-101", "buildingId", building.get("id"), "areaSqFt", "1200.00"),
                HttpStatus.CREATED);
        unitId = (String) unit.get("id");

        ResponseEntity<String> assign = rest.exchange(url("/api/units/" + unitId + "/residents/" + residentId + "?relationshipType=OWNER"),
                HttpMethod.POST, new HttpEntity<>(auth(admin)), String.class);
        assertEquals(HttpStatus.OK, assign.getStatusCode(), assign.getBody());

        Map<String, Object> config = new HashMap<>();
        config.put("description", "Fixed maintenance");
        config.put("housingComplexId", societyA);
        config.put("rate", "500.00");
        config.put("rateUnit", "fixed");
        config.put("calculationBasis", "FIXED_AMOUNT");
        config.put("taxable", true); // Lombok `boolean isTaxable` is exposed as "taxable" on the wire
        config.put("validFrom", LocalDate.of(2020, 1, 1).toString());
        config.put("displayOrder", 10);
        Map<String, Object> savedConfig = post(admin, "/api/billing-config", config, HttpStatus.CREATED);
        assertEquals(Boolean.TRUE, savedConfig.get("taxable"), "config JSON uses the 'taxable' key");

        ResponseEntity<Map<String, Object>> bill = rest.exchange(
                url("/api/billing/generate?unitId=" + unitId + "&year=" + period.getYear() + "&month=" + period.getMonthValue()),
                HttpMethod.POST, new HttpEntity<>(auth(admin)), new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, bill.getStatusCode());
        billId = (String) bill.getBody().get("id");
        assertNotNull(billId);
        assertEquals("GENERATED", bill.getBody().get("status"));
        assertTrue(new BigDecimal(bill.getBody().get("amountDue").toString()).compareTo(new BigDecimal("500")) >= 0,
                "fixed charge (plus GST) must be billed");
    }

    @Test
    @Order(2)
    void staffRecordedPaymentIsSearchableAndTenantScoped() {
        String admin = login(ADMIN_A);
        post(admin, "/api/payments/record", Map.of(
                "billId", billId, "amountPaid", "100.00",
                "paymentDate", LocalDateTime.now().withNano(0).toString(),
                "paymentMode", "Cash", "notes", "counter"), HttpStatus.CREATED);

        Map<String, Object> page = get(admin, "/api/payments?paymentMode=Cash&page=0&size=10");
        List<?> content = (List<?>) page.get("content");
        assertEquals(1, content.size(), "society A admin sees its payment");
        assertEquals(billId, ((Map<?, ?>) content.get(0)).get("billId"));

        Map<String, Object> filteredOut = get(admin, "/api/payments?paymentMode=Cheque");
        assertEquals(0, ((List<?>) filteredOut.get("content")).size(), "mode filter applies");

        Map<String, Object> otherSociety = get(login(ADMIN_B), "/api/payments");
        assertEquals(0, ((List<?>) otherSociety.get("content")).size(), "society B must not see society A payments");

        ResponseEntity<String> resident = rest.exchange(url("/api/payments"), HttpMethod.GET,
                new HttpEntity<>(auth(login(RES_A))), String.class);
        assertEquals(HttpStatus.FORBIDDEN, resident.getStatusCode(), "residents cannot list all payments");
    }

    @Test
    @Order(3)
    void residentSeesUnitOnDashboardAndBillInLedger() {
        String resident = login(RES_A);
        Map<String, Object> dashboard = get(resident, "/api/user/dashboard");
        assertEquals(unitId, dashboard.get("unitId"), "dashboard exposes the resident's unit id");
        assertEquals(billId, dashboard.get("currentBillId"));

        String from = period.atDay(1).minusMonths(1).toString();
        String to = LocalDate.now().plusDays(1).toString();
        ResponseEntity<List<Map<String, Object>>> ledger = rest.exchange(
                url("/api/ledger?userId=" + residentId + "&unitId=" + unitId + "&fromDate=" + from + "&toDate=" + to),
                HttpMethod.GET, new HttpEntity<>(auth(resident)), new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, ledger.getStatusCode());
        assertTrue(ledger.getBody().stream().anyMatch(e -> "DEBIT".equals(e.get("entryType"))), "bill is debited");
        assertTrue(ledger.getBody().stream().anyMatch(e -> "CREDIT".equals(e.get("entryType"))), "payment is credited");
    }

    @Test
    @Order(4)
    void createIgnoresClientSuppliedIdsLikeBeforeTheMigration() {
        String admin = login(ADMIN_A);
        Map<String, Object> company = new HashMap<>();
        company.put("id", ""); // v1's company form always sent an empty id
        company.put("name", "Empty Id Co");
        Map<String, Object> created = post(admin, "/api/companies", company, HttpStatus.CREATED);
        assertNotNull(created.get("id"));
        assertNotEquals("", created.get("id"));

        Map<String, Object> building = new HashMap<>();
        building.put("id", "");
        building.put("name", "Empty Id Block");
        building.put("housingComplexId", societyA);
        Map<String, Object> createdBuilding = post(admin, "/api/buildings", building, HttpStatus.CREATED);
        assertNotEquals("", createdBuilding.get("id"));
    }

    // --- helpers ---

    private String saveComplex(String name, RealEstateCompany company) {
        HousingComplex c = new HousingComplex();
        c.setName(name);
        c.setAddress("Test");
        c.setRealEstateCompany(company);
        return complexRepository.save(c).getId();
    }

    private String saveUser(String name, String email, User.Role role, String societyId) {
        userRepository.findByEmail(email).ifPresent(userRepository::delete);
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPassword(passwordEncoder.encode(PW));
        u.setRole(role);
        u.setStatus(User.Status.ACTIVE);
        u.setSocietyId(societyId);
        return userRepository.save(u).getId();
    }

    private String login(String email) {
        ResponseEntity<Map<String, Object>> resp = rest.exchange(url("/api/auth/login"), HttpMethod.POST,
                new HttpEntity<>(Map.of("email", email, "password", PW), json(null)), new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, resp.getStatusCode());
        return resp.getBody().get("token").toString();
    }

    private Map<String, Object> post(String token, String path, Map<String, ?> body, HttpStatus expected) {
        ResponseEntity<Map<String, Object>> resp = rest.exchange(url(path), HttpMethod.POST,
                new HttpEntity<>(body, json(token)), new ParameterizedTypeReference<>() {});
        assertEquals(expected, resp.getStatusCode(), "POST " + path + " -> " + resp.getBody());
        return resp.getBody();
    }

    private Map<String, Object> get(String token, String path) {
        ResponseEntity<Map<String, Object>> resp = rest.exchange(url(path), HttpMethod.GET,
                new HttpEntity<>(auth(token)), new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, resp.getStatusCode(), "GET " + path);
        return resp.getBody();
    }

    private HttpHeaders auth(String token) {
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(token);
        return h;
    }

    private HttpHeaders json(String token) {
        HttpHeaders h = token == null ? new HttpHeaders() : auth(token);
        h.setContentType(MediaType.APPLICATION_JSON);
        return h;
    }

    private String url(String path) {
        return "http://localhost:" + port + path;
    }
}
