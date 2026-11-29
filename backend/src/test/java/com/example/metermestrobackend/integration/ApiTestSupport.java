package com.example.metermestrobackend.integration;

import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.HousingComplexRepository;
import com.example.metermestrobackend.repository.RealEstateCompanyRepository;
import com.example.metermestrobackend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Shared HTTP helpers for integration tests: seed societies and users, sign in, call the API. */
abstract class ApiTestSupport {

    protected static final String PW = "password";
    private static final JsonMapper JSON = JsonMapper.builder().build();

    @LocalServerPort protected int port;
    @Autowired protected TestRestTemplate rest;
    @Autowired protected UserRepository users;
    @Autowired protected HousingComplexRepository complexes;
    @Autowired protected RealEstateCompanyRepository companies;
    @Autowired protected PasswordEncoder encoder;

    protected RealEstateCompany company(String name) {
        RealEstateCompany c = new RealEstateCompany();
        c.setName(name);
        return companies.save(c);
    }

    protected String complex(String name, RealEstateCompany company) {
        HousingComplex h = new HousingComplex();
        h.setName(name);
        h.setAddress("Plot 12, Sector 4, Navi Mumbai");
        h.setRealEstateCompany(company);
        return complexes.save(h).getId();
    }

    protected String user(String name, String email, User.Role role, String societyId) {
        users.findByEmail(email).ifPresent(users::delete);
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPassword(encoder.encode(PW));
        u.setRole(role);
        u.setStatus(User.Status.ACTIVE);
        u.setSocietyId(societyId);
        return users.save(u).getId();
    }

    protected String login(String email) {
        ResponseEntity<String> r = rest.exchange(url("/api/auth/login"), HttpMethod.POST,
                new HttpEntity<>(Map.of("email", email, "password", PW)), String.class);
        assertEquals(HttpStatus.OK, r.getStatusCode(), "login " + email + " → " + r.getBody());
        return (String) parse(r.getBody()).get("token");
    }

    /** Building + unit + residents (relationship OWNER/TENANT). Returns the unit id. */
    protected String unit(String admin, String society, String building, String number, String area, Map<String, String> residents) {
        String buildingId = (String) call(admin, HttpMethod.POST, "/api/buildings",
                Map.of("name", building, "type", "Flats", "housingComplexId", society, "meterCapacityWatts", 2000), HttpStatus.CREATED).get("id");
        return unitIn(admin, buildingId, number, area, residents);
    }

    protected String unitIn(String admin, String buildingId, String number, String area, Map<String, String> residents) {
        String unitId = (String) call(admin, HttpMethod.POST, "/api/units",
                Map.of("number", number, "buildingId", buildingId, "areaSqFt", area), HttpStatus.CREATED).get("id");
        residents.forEach((userId, relation) -> {
            ResponseEntity<String> r = rest.exchange(url("/api/units/" + unitId + "/residents/" + userId + "?relationshipType=" + relation),
                    HttpMethod.POST, new HttpEntity<>(auth(admin)), String.class);
            assertEquals(HttpStatus.OK, r.getStatusCode(), r.getBody());
        });
        return unitId;
    }

    protected Map<String, Object> head(String token, String society, String description, String rate, String basis, String period,
                                       String applicability, String baseConfigId, int order) {
        Map<String, Object> c = new HashMap<>();
        c.put("description", description);
        c.put("housingComplexId", society);
        c.put("rate", rate);
        c.put("rateUnit", "fixed");
        c.put("calculationBasis", basis);
        c.put("taxable", false);
        c.put("validFrom", LocalDate.of(2020, 1, 1).toString());
        c.put("displayOrder", order);
        c.put("ratePeriod", period);
        c.put("applicability", applicability);
        c.put("baseConfigId", baseConfigId);
        return call(token, HttpMethod.POST, "/api/billing-config", c, HttpStatus.CREATED);
    }

    protected Map<String, Object> generate(String token, String unitId, int year, int month) {
        return call(token, HttpMethod.POST, "/api/billing/generate?unitId=" + unitId + "&year=" + year + "&month=" + month, null, HttpStatus.OK);
    }

    protected HttpHeaders auth(String token) {
        HttpHeaders h = new HttpHeaders();
        if (token != null) h.setBearerAuth(token);
        h.setContentType(MediaType.APPLICATION_JSON);
        return h;
    }

    protected String url(String path) {
        return "http://localhost:" + port + path;
    }

    protected Map<String, Object> call(String token, HttpMethod method, String path, Object body, HttpStatus expected) {
        ResponseEntity<String> r = rest.exchange(url(path), method, new HttpEntity<>(body, auth(token)), String.class);
        assertEquals(expected, r.getStatusCode(), method + " " + path + " → " + r.getBody());
        return parse(r.getBody());
    }

    protected List<Map<String, Object>> callList(String token, String path) {
        ResponseEntity<String> r = rest.exchange(url(path), HttpMethod.GET, new HttpEntity<>(auth(token)), String.class);
        assertEquals(HttpStatus.OK, r.getStatusCode(), path + " → " + r.getBody());
        return JSON.readValue(r.getBody(), new TypeReference<List<Map<String, Object>>>() {});
    }

    protected HttpStatusCode status(String token, HttpMethod method, String path, Object body) {
        return rest.exchange(url(path), method, new HttpEntity<>(body, auth(token)), String.class).getStatusCode();
    }

    protected static Map<String, Object> parse(String body) {
        if (body == null || body.isBlank() || !body.trim().startsWith("{")) return new HashMap<>();
        return new HashMap<>(JSON.readValue(body, new TypeReference<Map<String, Object>>() {}));
    }

    protected static BigDecimal num(Object o) {
        return new BigDecimal(o.toString());
    }

    protected static void money(String expected, Object actual, String what) {
        assertEquals(0, new BigDecimal(expected).compareTo(num(actual)), what + ": expected " + expected + " but was " + actual);
    }
}
