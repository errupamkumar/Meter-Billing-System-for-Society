package com.example.metermestrobackend.integration;

import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.HousingComplexRepository;
import com.example.metermestrobackend.repository.RealEstateCompanyRepository;
import com.example.metermestrobackend.repository.UserRepository;
import org.junit.jupiter.api.*;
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
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Finance and accounting module over real HTTP: chart of accounts, invoices, receipts, expenses,
 * vendor payments, journals, role permissions, financial statements (which must tie out),
 * tenant isolation and the maintenance-billing sync.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureTestRestTemplate
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class FinanceAccountingIntegrationTest {

    private static final String PW = "password";
    private static final String ADMIN = "fin-admin@test.local", ACCOUNTANT = "fin-acct@test.local", BILLING = "fin-billing@test.local",
            VIEWER = "fin-viewer@test.local", RESIDENT = "fin-res@test.local", ADMIN_B = "fin-admin-b@test.local";
    private static final LocalDate TODAY = LocalDate.now();

    @LocalServerPort private int port;
    @Autowired private TestRestTemplate rest;
    @Autowired private UserRepository users;
    @Autowired private HousingComplexRepository complexes;
    @Autowired private RealEstateCompanyRepository companies;
    @Autowired private PasswordEncoder encoder;

    private String society;
    private final Map<String, String> account = new HashMap<>(); // code → id
    private String invoiceId, customerId, vendorId, journalId, residentId;

    @BeforeAll
    void seed() {
        RealEstateCompany c = new RealEstateCompany();
        c.setName("Fin Co");
        c = companies.save(c);
        society = complex("Fin Society", c);
        String societyB = complex("Fin Society B", c);
        user("Fin Admin", ADMIN, User.Role.SOCIETY_ADMIN, society);
        user("Asha Accountant", ACCOUNTANT, User.Role.ACCOUNTANT, society);
        user("Bilal Billing", BILLING, User.Role.BILLING_USER, society);
        user("Vera Viewer", VIEWER, User.Role.VIEWER, society);
        residentId = user("Fin Resident", RESIDENT, User.Role.RESIDENT, society);
        user("Admin B", ADMIN_B, User.Role.SOCIETY_ADMIN, societyB);
    }

    @Test @Order(1)
    void rolesLogIntoTheFinancePortalWithTheirDefaultPermissions() {
        assertEquals("finance", loginBody(ACCOUNTANT).get("role"));
        assertEquals("finance", loginBody(VIEWER).get("role"));
        assertEquals("admin", loginBody(ADMIN).get("role"));

        Map<String, Object> me = get(login(VIEWER), "/api/finance/me");
        assertEquals(Set.of("FINANCE_VIEW", "REPORTS_VIEW"), new HashSet<>(list(me.get("permissions"))));
        Map<String, Object> billing = get(login(BILLING), "/api/finance/me");
        assertTrue(list(billing.get("permissions")).contains("INVOICE_CREATE"));
        assertFalse(list(billing.get("permissions")).contains("JOURNAL_POST"));
        assertTrue(list(get(login(RESIDENT), "/api/finance/me").get("permissions")).isEmpty());
        assertEquals(HttpStatus.FORBIDDEN, status(login(RESIDENT), HttpMethod.GET, "/api/finance/accounts", null));
    }

    @Test @Order(2)
    void aDefaultChartOfAccountsIsCreated() {
        List<Map<String, Object>> chart = getList(login(ACCOUNTANT), "/api/finance/accounts");
        assertTrue(chart.size() >= 30);
        chart.forEach(a -> account.put((String) a.get("code"), (String) a.get("id")));
        assertTrue(chart.stream().anyMatch(a -> "CASH".equals(a.get("systemKey"))));
        assertTrue(chart.stream().anyMatch(a -> "MAINT_RECEIVABLE".equals(a.get("systemKey"))));
    }

    @Test @Order(3)
    void billingUserRaisesAndIssuesAnInvoice_viewerCannot() {
        String billing = login(BILLING);
        customerId = (String) post(billing, "/api/finance/parties", Map.of("name", "Sharma Caterers", "type", "CUSTOMER", "gstin", ""), HttpStatus.CREATED).get("id");
        Map<String, Object> body = invoiceBody(true);
        Map<String, Object> inv = post(billing, "/api/finance/invoices", body, HttpStatus.CREATED);
        invoiceId = (String) inv.get("id");
        assertEquals("ISSUED", inv.get("status"));
        assertEquals(0, new BigDecimal("1680.00").compareTo(num(inv.get("total"))), "1000 + 18% GST + 500 exempt");
        assertEquals(0, new BigDecimal("90.00").compareTo(num(inv.get("cgst"))));
        assertTrue(((String) inv.get("number")).matches("INV/\\d{2}-\\d{2}/0001"), (String) inv.get("number"));
        assertNotNull(inv.get("voucherId"));

        assertEquals(HttpStatus.FORBIDDEN, status(login(VIEWER), HttpMethod.POST, "/api/finance/invoices", invoiceBody(false)));
    }

    @Test @Order(4)
    void receiptsCannotExceedTheBalance() {
        String billing = login(BILLING);
        Map<String, Object> over = Map.of("date", TODAY.toString(), "amount", "5000", "accountId", account.get("3100"), "mode", "UPI");
        assertEquals(HttpStatus.BAD_REQUEST, status(billing, HttpMethod.POST, "/api/finance/invoices/" + invoiceId + "/receipts", over));
        Map<String, Object> inv = post(billing, "/api/finance/invoices/" + invoiceId + "/receipts",
                Map.of("date", TODAY.toString(), "amount", "680", "accountId", account.get("3100"), "mode", "UPI", "reference", "UPI-77"), HttpStatus.OK);
        assertEquals("PARTIALLY_PAID", inv.get("status"));
        assertEquals(0, new BigDecimal("1000.00").compareTo(num(inv.get("balance"))));
        // An income account is not a cash or bank account.
        assertEquals(HttpStatus.BAD_REQUEST, status(billing, HttpMethod.POST, "/api/finance/invoices/" + invoiceId + "/receipts",
                Map.of("date", TODAY.toString(), "amount", "10", "accountId", account.get("4100"))));
    }

    @Test @Order(5)
    void accountantRecordsExpensesOnCreditAndPaysTheVendor() {
        String acct = login(ACCOUNTANT);
        vendorId = (String) post(acct, "/api/finance/parties", Map.of("name", "Raju Plumbing Works", "type", "VENDOR"), HttpStatus.CREATED).get("id");
        Map<String, Object> exp = new HashMap<>(Map.of("date", TODAY.toString(), "accountId", account.get("5200"), "vendorId", vendorId,
                "description", "Pump repair", "amount", "2000", "taxRate", "18", "reference", "RPW-55"));
        Map<String, Object> e = post(acct, "/api/finance/expenses", exp, HttpStatus.CREATED);
        assertEquals("UNPAID", e.get("status"));
        assertEquals(0, new BigDecimal("2360.00").compareTo(num(e.get("total"))));
        Map<String, Object> paid = post(acct, "/api/finance/expenses/" + e.get("id") + "/payments",
                Map.of("date", TODAY.toString(), "amount", "2360", "accountId", account.get("3000"), "mode", "Cash"), HttpStatus.OK);
        assertEquals("PAID", paid.get("status"));

        Map<String, Object> direct = post(acct, "/api/finance/expenses", Map.of("date", TODAY.toString(), "accountId", account.get("5000"),
                "description", "Common area electricity", "amount", "500", "taxRate", "0", "paidFromAccountId", account.get("3100")), HttpStatus.CREATED);
        assertEquals("PAID", direct.get("status"));
        // An unpaid bill needs a vendor.
        assertEquals(HttpStatus.BAD_REQUEST, status(acct, HttpMethod.POST, "/api/finance/expenses", Map.of("date", TODAY.toString(),
                "accountId", account.get("5110"), "description", "Housekeeping", "amount", "100", "taxRate", "0")));
    }

    @Test @Order(6)
    void journalsMustBalance() {
        String acct = login(ACCOUNTANT);
        Map<String, Object> unbalanced = Map.of("type", "JOURNAL", "date", TODAY.toString(), "narration", "Corpus contribution", "lines", List.of(
                Map.of("accountId", account.get("3100"), "debit", "10000"),
                Map.of("accountId", account.get("1000"), "credit", "9000")));
        assertEquals(HttpStatus.BAD_REQUEST, status(acct, HttpMethod.POST, "/api/finance/vouchers", unbalanced));
        Map<String, Object> ok = post(acct, "/api/finance/vouchers", Map.of("type", "RECEIPT", "date", TODAY.toString(), "narration", "Corpus contribution",
                "lines", List.of(Map.of("accountId", account.get("3100"), "debit", "10000"), Map.of("accountId", account.get("1000"), "credit", "10000"))), HttpStatus.CREATED);
        assertTrue(((String) ok.get("number")).startsWith("RV/"));
        journalId = (String) post(acct, "/api/finance/vouchers", Map.of("type", "JOURNAL", "date", TODAY.toString(), "narration", "Wrong entry",
                "lines", List.of(Map.of("accountId", account.get("5500"), "debit", "50"), Map.of("accountId", account.get("3100"), "credit", "50"))), HttpStatus.CREATED).get("id");
        post(acct, "/api/finance/vouchers/" + journalId + "/cancel", Map.of("reason", "Posted twice"), HttpStatus.OK);
        assertEquals(HttpStatus.FORBIDDEN, status(login(BILLING), HttpMethod.POST, "/api/finance/vouchers", unbalanced));
    }

    @Test @Order(7)
    void statementsTieOut() {
        String viewer = login(VIEWER);
        YearMonth m = YearMonth.from(TODAY);
        String range = "from=" + m.atDay(1) + "&to=" + m.atEndOfMonth();

        Map<String, Object> pl = get(viewer, "/api/finance/reports/profit-and-loss?" + range);
        assertEquals(0, new BigDecimal("1500.00").compareTo(num(pl.get("totalIncome"))), "invoice income");
        assertEquals(0, new BigDecimal("2500.00").compareTo(num(pl.get("totalExpenses"))), "2000 repairs + 500 electricity; the cancelled 50 does not count");
        assertEquals(0, new BigDecimal("-1000.00").compareTo(num(pl.get("netProfit"))));

        Map<String, Object> tb = get(viewer, "/api/finance/reports/trial-balance?asOf=" + TODAY);
        assertEquals(Boolean.TRUE, tb.get("balanced"));

        Map<String, Object> bs = get(viewer, "/api/finance/reports/balance-sheet?asOf=" + TODAY);
        assertEquals(Boolean.TRUE, bs.get("balanced"), "assets = liabilities + equity + surplus");
        assertEquals(0, new BigDecimal("-1000.00").compareTo(num(bs.get("surplus"))));

        Map<String, Object> cf = get(viewer, "/api/finance/reports/cash-flow?" + range);
        assertEquals(0, new BigDecimal("7820.00").compareTo(num(cf.get("netChange"))), "680 + 10000 − 2360 − 500");
        assertEquals(0, num(cf.get("closingCash")).compareTo(num(cf.get("openingCash")).add(num(cf.get("netChange")))));

        Map<String, Object> ledger = get(viewer, "/api/finance/reports/ledger?accountId=" + account.get("3100") + "&" + range);
        assertEquals(0, new BigDecimal("10180.00").compareTo(num(ledger.get("closing"))), "680 + 10000 − 500");

        Map<String, Object> ar = get(viewer, "/api/finance/reports/receivables");
        assertEquals(0, new BigDecimal("1000.00").compareTo(num(((Map<?, ?>) ar.get("total")).get("total"))));

        Map<String, Object> periodic = get(viewer, "/api/finance/reports/periodic?" + range + "&granularity=DAY");
        assertEquals(0, new BigDecimal("-1000.00").compareTo(num(((Map<?, ?>) periodic.get("total")).get("net"))));

        Map<String, Object> dash = get(viewer, "/api/finance/dashboard?granularity=MONTH");
        Map<?, ?> revenue = ((List<Map<?, ?>>) dash.get("kpis")).stream().filter(k -> "REVENUE".equals(k.get("key"))).findFirst().orElseThrow();
        assertEquals(0, new BigDecimal("1500.00").compareTo(num(revenue.get("value"))));
    }

    @Test @Order(8)
    void invoicesWithReceiptsCannotBeCancelled_andOtherSocietiesSeeNothing() {
        assertEquals(HttpStatus.CONFLICT, status(login(ADMIN), HttpMethod.POST, "/api/finance/invoices/" + invoiceId + "/cancel", Map.of("reason", "test")));
        String adminB = login(ADMIN_B);
        assertTrue(getList(adminB, "/api/finance/invoices").isEmpty());
        assertEquals(HttpStatus.NOT_FOUND, status(adminB, HttpMethod.GET, "/api/finance/invoices/" + invoiceId, null));
        assertEquals(HttpStatus.NOT_FOUND, status(adminB, HttpMethod.GET, "/api/finance/vouchers/" + journalId, null));
    }

    @Test @Order(9)
    void adminsConfigurePermissionsAndInvoiceFormat() {
        String admin = login(ADMIN);
        put(admin, "/api/finance/permissions", Map.of("role", "VIEWER", "permission", "INVOICE_CREATE", "granted", true));
        assertTrue(list(get(login(VIEWER), "/api/finance/me").get("permissions")).contains("INVOICE_CREATE"));
        post(admin, "/api/finance/permissions/reset", Map.of(), HttpStatus.OK);
        assertFalse(list(get(login(VIEWER), "/api/finance/me").get("permissions")).contains("INVOICE_CREATE"));
        assertEquals(HttpStatus.FORBIDDEN, status(login(ACCOUNTANT), HttpMethod.PUT, "/api/finance/permissions",
                Map.of("role", "VIEWER", "permission", "INVOICE_CREATE", "granted", true)));

        Map<String, Object> settings = get(admin, "/api/finance/settings");
        settings.put("invoicePrefix", "HALL");
        settings.put("invoiceNumberFormat", "{PREFIX}-{YYYY}-{SEQ}");
        settings.put("invoiceApprovalRequired", true);
        settings.put("customFields", List.of(Map.of("key", "event", "label", "Event name", "required", true)));
        Map<String, Object> saved = put(admin, "/api/finance/settings", settings);
        assertEquals("HALL-" + TODAY.getYear() + "-NNNN", saved.get("nextInvoiceNumber"));

        // With approval on, a billing user's "issue" is refused; a draft is fine; the required field is enforced on issue.
        String billing = login(BILLING);
        assertEquals(HttpStatus.FORBIDDEN, status(billing, HttpMethod.POST, "/api/finance/invoices", invoiceBody(true)));
        String draft = (String) post(billing, "/api/finance/invoices", invoiceBody(false), HttpStatus.CREATED).get("id");
        assertEquals(HttpStatus.BAD_REQUEST, status(admin, HttpMethod.POST, "/api/finance/invoices/" + draft + "/issue", null));
    }

    @Test @Order(10)
    void maintenanceBillsAndPaymentsArePostedOnceByTheSync() {
        String admin = login(ADMIN);
        YearMonth period = YearMonth.now().minusMonths(1);
        Map<String, Object> building = post(admin, "/api/buildings", Map.of("name", "Fin Block", "type", "Flats", "housingComplexId", society, "meterCapacityWatts", 2000), HttpStatus.CREATED);
        String unitId = (String) post(admin, "/api/units", Map.of("number", "F-1", "buildingId", building.get("id"), "areaSqFt", "1000.00"), HttpStatus.CREATED).get("id");
        rest.exchange(url("/api/units/" + unitId + "/residents/" + residentId + "?relationshipType=OWNER"), HttpMethod.POST, new HttpEntity<>(auth(admin)), String.class);
        Map<String, Object> cfg = new HashMap<>(Map.of("description", "Maintenance", "housingComplexId", society, "rate", "1000.00", "rateUnit", "fixed",
                "calculationBasis", "FIXED_AMOUNT", "taxable", true, "validFrom", "2020-01-01", "displayOrder", 10));
        post(admin, "/api/billing-config", cfg, HttpStatus.CREATED);
        ResponseEntity<Map<String, Object>> bill = rest.exchange(url("/api/billing/generate?unitId=" + unitId + "&year=" + period.getYear() + "&month=" + period.getMonthValue()),
                HttpMethod.POST, new HttpEntity<>(auth(admin)), new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, bill.getStatusCode());
        BigDecimal billed = num(bill.getBody().get("currentCharges"));
        post(admin, "/api/payments/record", Map.of("billId", bill.getBody().get("id"), "amountPaid", "500", "paymentDate",
                LocalDateTime.now().withNano(0).toString(), "paymentMode", "Cash"), HttpStatus.CREATED);

        Map<String, Object> first = post(admin, "/api/finance/sync", null, HttpStatus.OK);
        assertEquals(1, first.get("billsPosted"));
        assertEquals(1, first.get("paymentsPosted"));
        Map<String, Object> again = post(admin, "/api/finance/sync", null, HttpStatus.OK);
        assertEquals(0, again.get("billsPosted"));
        assertEquals(0, again.get("paymentsPosted"));

        Map<String, Object> members = get(admin, "/api/finance/reports/receivables");
        assertEquals(0, billed.subtract(new BigDecimal("500")).compareTo(num(members.get("memberDues"))), "bill less the cash payment");
        assertEquals(Boolean.TRUE, get(admin, "/api/finance/reports/balance-sheet?asOf=" + TODAY).get("balanced"));
    }

    // ------------------------------------------------------------------ helpers
    private Map<String, Object> invoiceBody(boolean issue) {
        Map<String, Object> b = new HashMap<>();
        b.put("partyId", customerId);
        b.put("date", TODAY.toString());
        b.put("interState", false);
        b.put("issue", issue);
        b.put("lines", List.of(
                Map.of("description", "Community hall hire", "quantity", "1", "rate", "1000", "taxRate", "18"),
                Map.of("description", "Cleaning deposit (exempt)", "quantity", "1", "rate", "500", "taxRate", "0")));
        return b;
    }

    private String complex(String name, RealEstateCompany company) {
        HousingComplex h = new HousingComplex();
        h.setName(name);
        h.setAddress("Test");
        h.setRealEstateCompany(company);
        return complexes.save(h).getId();
    }

    private String user(String name, String email, User.Role role, String societyId) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPassword(encoder.encode(PW));
        u.setRole(role);
        u.setStatus(User.Status.ACTIVE);
        u.setSocietyId(societyId);
        return users.save(u).getId();
    }

    private Map<String, Object> loginBody(String email) {
        ResponseEntity<Map<String, Object>> r = rest.exchange(url("/api/auth/login"), HttpMethod.POST,
                new HttpEntity<>(Map.of("email", email, "password", PW)), new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, r.getStatusCode());
        return r.getBody();
    }

    private String login(String email) {
        return (String) loginBody(email).get("token");
    }

    private HttpHeaders auth(String token) {
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(token);
        h.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
        return h;
    }

    private String url(String path) {
        return "http://localhost:" + port + path;
    }

    private Map<String, Object> get(String token, String path) {
        ResponseEntity<Map<String, Object>> r = rest.exchange(url(path), HttpMethod.GET, new HttpEntity<>(auth(token)), new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, r.getStatusCode(), path);
        return r.getBody();
    }

    private List<Map<String, Object>> getList(String token, String path) {
        ResponseEntity<List<Map<String, Object>>> r = rest.exchange(url(path), HttpMethod.GET, new HttpEntity<>(auth(token)), new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, r.getStatusCode(), path);
        return r.getBody();
    }

    private Map<String, Object> post(String token, String path, Object body, HttpStatus expected) {
        ResponseEntity<String> raw = rest.exchange(url(path), HttpMethod.POST, new HttpEntity<>(body, auth(token)), String.class);
        assertEquals(expected, raw.getStatusCode(), path + " → " + raw.getBody());
        if (raw.getBody() == null || raw.getBody().isBlank() || !raw.getBody().startsWith("{")) return new HashMap<>();
        return new HashMap<>(tools.jackson.databind.json.JsonMapper.builder().build().readValue(raw.getBody(), new tools.jackson.core.type.TypeReference<Map<String, Object>>() {}));
    }

    private Map<String, Object> put(String token, String path, Object body) {
        ResponseEntity<Map<String, Object>> r = rest.exchange(url(path), HttpMethod.PUT, new HttpEntity<>(body, auth(token)), new ParameterizedTypeReference<>() {});
        assertEquals(HttpStatus.OK, r.getStatusCode(), path);
        return r.getBody();
    }

    private HttpStatusCode status(String token, HttpMethod method, String path, Object body) {
        return rest.exchange(url(path), method, new HttpEntity<>(body, auth(token)), String.class).getStatusCode();
    }

    @SuppressWarnings("unchecked")
    private static List<String> list(Object o) {
        return (List<String>) o;
    }

    private static BigDecimal num(Object o) {
        return new BigDecimal(o.toString());
    }
}
