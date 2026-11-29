package com.example.metermestrobackend.integration;

import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.model.User;
import org.junit.jupiter.api.*;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Reproduces a real client's maintenance bill using configuration only (no client-specific code):
 *
 * <pre>
 *   Sinking fund        ₹2.50 / sq ft / year      370 sq ft →   77
 *   Repair fund         ₹7.50 / sq ft / year      370 sq ft →  231
 *   Service charges     ₹1,200 a month                       → 1200
 *   Parking             per unit (unit charge)               →    0
 *   Non-occupancy       10% of service charges, tenanted     →  120
 *   Interest@21%        21% a year, monthly, on 1,628        →   28
 *   Outstanding                                             → 1628
 *   Total                                                   → 3284  "Rupees Three Thousand Two Hundred Eighty-Four Only"
 *   Bill no. {SEQ}/{FY} (e.g. 139/26-27), dated the 1st, due the 15th.
 * </pre>
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureTestRestTemplate
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class ClientBillReproductionIntegrationTest extends ApiTestSupport {

    private static final String ADMIN = "chs-admin@test.local", ACCOUNTANT = "chs-acct@test.local", BILLING = "chs-billing@test.local",
            VIEWER = "chs-viewer@test.local", OWNER = "chs-owner@test.local", TENANT = "chs-tenant@test.local",
            OWNER2 = "chs-owner2@test.local", ADMIN_B = "chs-admin-b@test.local", OWNER_B = "chs-owner-b@test.local";

    private String society, societyB;
    private String ownerId, tenantId, owner2Id, ownerBId;
    private String shop, flat;
    private String serviceHeadId, parkingHeadId;
    private String flatSeptemberBill;

    @BeforeAll
    void seed() {
        RealEstateCompany c = company("CHS Co");
        society = complex("Shanti Kunj CHS Ltd", c);
        societyB = complex("Other CHS Ltd", c);
        user("Chairman", ADMIN, User.Role.SOCIETY_ADMIN, society);
        user("Treasurer", ACCOUNTANT, User.Role.ACCOUNTANT, society);
        user("Billing Clerk", BILLING, User.Role.BILLING_USER, society);
        user("Auditor", VIEWER, User.Role.VIEWER, society);
        ownerId = user("Shop Owner", OWNER, User.Role.RESIDENT, society);
        tenantId = user("Shop Tenant", TENANT, User.Role.RESIDENT, society);
        owner2Id = user("Flat Owner", OWNER2, User.Role.RESIDENT, society);
        user("Admin B", ADMIN_B, User.Role.SOCIETY_ADMIN, societyB);
        ownerBId = user("Owner B", OWNER_B, User.Role.RESIDENT, societyB);
    }

    @Test @Order(1)
    void defaultsKeepTheExistingBehaviour() {
        Map<String, Object> p = call(login(OWNER), HttpMethod.GET, "/api/billing-profile", null, HttpStatus.OK);
        assertEquals("{PREFIX}/{FY}/{UNIT}-{SEQ}", p.get("billNumberFormat"), "the pre-existing numbering until a society changes it");
        assertEquals("ARG", p.get("billNumberPrefix"));
        assertEquals("FLAT_PERCENT", p.get("interestMethod"), "legacy late-fee % until a society chooses otherwise");
        assertEquals("CLASSIC_GST", p.get("layout"));
        assertEquals(Boolean.TRUE, p.get("gstApplicable"));
    }

    @Test @Order(2)
    void theTreasurerConfiguresTheSocietysBillFormatAndRules() {
        String acct = login(ACCOUNTANT);
        Map<String, Object> p = call(acct, HttpMethod.GET, "/api/billing-profile", null, HttpStatus.OK);
        p.remove("sampleBillNumber");
        p.remove("warnings");
        p.putAll(Map.ofEntries(
                Map.entry("billNumberFormat", "{SEQ}/{FY}"), Map.entry("billNumberPadding", 1),
                Map.entry("billDateRule", "FIRST_OF_PERIOD"), Map.entry("dueRule", "DAY_OF_MONTH"), Map.entry("dueDayOfMonth", 15),
                Map.entry("interestMethod", "ANNUAL_RATE_MONTHLY"), Map.entry("interestRateAnnual", 21),
                Map.entry("interestLabel", "Interest@{RATE}%"), Map.entry("interestRounding", "NEAREST_RUPEE"),
                Map.entry("gstApplicable", false), Map.entry("lineRounding", "NEAREST_RUPEE"), Map.entry("totalRounding", "NEAREST_RUPEE"),
                Map.entry("layout", "SOCIETY_STANDARD"), Map.entry("billTitle", "Maintenance Bill"),
                Map.entry("registrationNumber", "Regn. No. TNA/(TNA)/HSG/TC/0000/2010"), Map.entry("showZeroLines", true),
                Map.entry("payeeName", "Shanti Kunj CHS Ltd"), Map.entry("bankDetails", "Bank A/C 000000000000, IFSC TEST0000001"),
                Map.entry("signatoryFor", "For {SOCIETY}"), Map.entry("signatoryTitle", "Hon. Chairman/Secretary/Treasurer")));

        // A format without {SEQ} could repeat numbers: refused.
        Map<String, Object> bad = new HashMap<>(p);
        bad.put("billNumberFormat", "{FY}/{UNIT}");
        assertEquals(HttpStatus.BAD_REQUEST, status(acct, HttpMethod.PUT, "/api/billing-profile", bad));
        // The billing clerk and the viewer may not change billing rules; residents neither.
        assertEquals(HttpStatus.FORBIDDEN, status(login(BILLING), HttpMethod.PUT, "/api/billing-profile", p));
        assertEquals(HttpStatus.FORBIDDEN, status(login(VIEWER), HttpMethod.PUT, "/api/billing-profile", p));
        assertEquals(HttpStatus.FORBIDDEN, status(login(OWNER), HttpMethod.PUT, "/api/billing-profile", p));

        Map<String, Object> saved = call(acct, HttpMethod.PUT, "/api/billing-profile", p, HttpStatus.OK);
        assertEquals("SOCIETY_STANDARD", saved.get("layout"));
        assertTrue(((String) saved.get("sampleBillNumber")).matches("\\d+/\\d{2}-\\d{2}"), (String) saved.get("sampleBillNumber"));
        @SuppressWarnings("unchecked") List<String> warnings = (List<String>) saved.get("warnings");
        assertTrue(warnings.stream().anyMatch(w -> w.contains("12%")), "21% is flagged against the 2026 rules: " + warnings);
    }

    @Test @Order(3)
    void chargeHeadsAreConfiguredNotCoded() {
        String acct = login(ACCOUNTANT);
        head(acct, society, "Sinking Fund", "2.50", "AREA", "ANNUAL", "ALL", null, 10);
        head(acct, society, "Repair Fund", "7.50", "AREA", "ANNUAL", "ALL", null, 20);
        serviceHeadId = (String) head(acct, society, "Service Charges", "1200", "FIXED_AMOUNT", "MONTHLY", "ALL", null, 30).get("id");
        parkingHeadId = (String) head(acct, society, "Parking Charges", "0", "FIXED_AMOUNT", "MONTHLY", "ALL", null, 40).get("id");

        // A percentage head needs a base head, and the base cannot itself be a percentage.
        Map<String, Object> noBase = new HashMap<>(Map.of("description", "Bad", "housingComplexId", society, "rate", "10", "rateUnit", "%",
                "calculationBasis", "PERCENT_OF_HEAD", "taxable", false, "validFrom", "2020-01-01"));
        assertEquals(HttpStatus.BAD_REQUEST, status(acct, HttpMethod.POST, "/api/billing-config", noBase));
        Map<String, Object> noc = head(acct, society, "Non-Occupancy Charges", "10", "PERCENT_OF_HEAD", "MONTHLY", "TENANT_OCCUPIED", serviceHeadId, 50);
        assertEquals(serviceHeadId, noc.get("baseConfigId"));
        Map<String, Object> chained = new HashMap<>(noBase);
        chained.put("baseConfigId", noc.get("id"));
        assertEquals(HttpStatus.BAD_REQUEST, status(acct, HttpMethod.POST, "/api/billing-config", chained));
        Map<String, Object> negative = new HashMap<>(noBase);
        negative.putAll(Map.of("calculationBasis", "FIXED_AMOUNT", "rate", "-5"));
        assertEquals(HttpStatus.BAD_REQUEST, status(acct, HttpMethod.POST, "/api/billing-config", negative));

        // Residents and viewers cannot add charge heads.
        assertEquals(HttpStatus.FORBIDDEN, status(login(OWNER), HttpMethod.POST, "/api/billing-config", noBase));
        assertEquals(HttpStatus.FORBIDDEN, status(login(VIEWER), HttpMethod.POST, "/api/billing-config", noBase));
    }

    @Test @Order(4)
    void unitsOccupancyAndUnitSpecificCharges() {
        String admin = login(ADMIN);
        shop = unit(admin, society, "Wing A", "1", "370.00", Map.of(ownerId, "OWNER", tenantId, "TENANT"));
        flat = unit(admin, society, "Wing B", "102", "306.00", Map.of(owner2Id, "OWNER"));

        String acct = login(ACCOUNTANT);
        Map<String, Object> override = call(acct, HttpMethod.PUT, "/api/unit-charges",
                Map.of("unitId", flat, "billItemConfigId", parkingHeadId, "amount", "300", "excluded", false, "note", "Two-wheeler + car"), HttpStatus.OK);
        assertNotNull(override.get("id"));
        assertEquals(1, callList(acct, "/api/unit-charges?billItemConfigId=" + parkingHeadId).size());
        assertEquals(HttpStatus.FORBIDDEN, status(login(OWNER2), HttpMethod.PUT, "/api/unit-charges",
                Map.of("unitId", flat, "billItemConfigId", parkingHeadId, "amount", "0", "excluded", true)));
        assertEquals(HttpStatus.BAD_REQUEST, status(acct, HttpMethod.PUT, "/api/unit-charges",
                Map.of("unitId", flat, "billItemConfigId", parkingHeadId, "amount", "-1", "excluded", false)));
    }

    @Test @Order(5)
    void septemberBills() {
        String clerk = login(BILLING); // the billing user has "Generate maintenance bills" by default
        Map<String, Object> shopSep = generate(clerk, shop, 2026, 9);
        assertEquals("2026-09-01", shopSep.get("billDate"));
        assertEquals("2026-09-15", shopSep.get("dueDate"));
        assertTrue(((String) shopSep.get("billNumber")).matches("\\d+/26-27"), (String) shopSep.get("billNumber"));
        Map<String, String> lines = lines(shopSep);
        assertEquals(List.of("Sinking Fund", "Repair Fund", "Service Charges", "Parking Charges", "Non-Occupancy Charges"), new ArrayList<>(lines.keySet()));
        money("77", lines.get("Sinking Fund"), "sinking fund");
        money("231", lines.get("Repair Fund"), "repair fund");
        money("1200", lines.get("Service Charges"), "service charges");
        money("0", lines.get("Parking Charges"), "parking");
        money("120", lines.get("Non-Occupancy Charges"), "non-occupancy, tenanted unit");
        money("1628", shopSep.get("currentCharges"), "current charges");
        money("0", shopSep.get("totalGstAmount"), "society is not registered for GST");
        money("1628", shopSep.get("amountDue"), "first bill");

        Map<String, Object> flatSep = generate(clerk, flat, 2026, 9);
        flatSeptemberBill = (String) flatSep.get("id");
        Map<String, String> flatLines = lines(flatSep);
        money("64", flatLines.get("Sinking Fund"), "306 sq ft");
        money("191", flatLines.get("Repair Fund"), "306 sq ft");
        money("300", flatLines.get("Parking Charges"), "unit-specific parking");
        money("0", flatLines.get("Non-Occupancy Charges"), "owner-occupied: shown as zero");
        money("1755", flatSep.get("amountDue"), "flat total");
        assertNotEquals(shopSep.get("billNumber"), flatSep.get("billNumber"), "one series across the society");

        assertEquals(HttpStatus.FORBIDDEN, status(login(VIEWER), HttpMethod.POST, "/api/billing/generate?unitId=" + shop + "&year=2026&month=9", null));
        assertEquals(HttpStatus.FORBIDDEN, status(login(OWNER), HttpMethod.POST, "/api/billing/generate?unitId=" + shop + "&year=2026&month=9", null));
    }

    @Test @Order(6)
    void octoberBillMatchesTheClientsBillExactly() {
        String admin = login(ADMIN);
        // The flat pays September in full before the due date; the shop does not pay.
        call(admin, HttpMethod.POST, "/api/payments/record", Map.of("billId", flatSeptemberBill, "amountPaid", "1755",
                "paymentDate", LocalDateTime.of(2026, 9, 10, 11, 0).toString(), "paymentMode", "NEFT", "notes", "UTR 1234"), HttpStatus.CREATED);

        Map<String, Object> oct = generate(login(ACCOUNTANT), shop, 2026, 10);
        assertEquals("2026-10-01", oct.get("billDate"));
        assertEquals("2026-10-15", oct.get("dueDate"));
        money("1628", oct.get("currentCharges"), "current charges");
        money("1628", oct.get("previousDues"), "outstanding");
        money("28", oct.get("delayedPaymentCharges"), "Interest@21% on 1628");
        assertEquals("Interest@21%", oct.get("interestLabel"));
        money("3284", oct.get("amountDue"), "total");
        assertEquals("Rupees Three Thousand Two Hundred Eighty-Four Only", oct.get("amountDueInWords"));
        money("0", oct.get("roundOff"), "already whole rupees");

        Map<String, Object> flatOct = generate(admin, flat, 2026, 10);
        money("0", flatOct.get("previousDues"), "paid on time");
        money("0", flatOct.get("delayedPaymentCharges"), "no interest when paid");
        money("1755", flatOct.get("amountDue"), "flat October");
    }

    @Test @Order(7)
    void billNumbersAreUniquePerSocietyNotGlobally() {
        String adminB = login(ADMIN_B);
        String u = unit(adminB, societyB, "Wing Z", "Z-1", "500.00", Map.of(ownerBId, "OWNER"));
        head(adminB, societyB, "Maintenance", "1000", "FIXED_AMOUNT", "MONTHLY", "ALL", null, 10);
        Map<String, Object> billB = generate(adminB, u, 2026, 9);
        assertTrue(((String) billB.get("billNumber")).matches("ARG/26-27/Z-1-0001"), "society B starts its own series in the default format: " + billB.get("billNumber"));
        // Society B's bill used its own (default) profile: GST classic layout, no society A heads.
        assertEquals(Set.of("Maintenance"), lines(billB).keySet());
    }

    @Test @Order(8)
    void residentsSeeOnlyTheirOwnUnitsBills() {
        String tenant = login(TENANT);
        assertFalse(callList(tenant, "/api/billing/unit/" + shop).isEmpty(), "the tenant lives in the shop");
        assertEquals(HttpStatus.FORBIDDEN, status(tenant, HttpMethod.GET, "/api/billing/unit/" + flat, null));
        assertEquals(HttpStatus.FORBIDDEN, status(tenant, HttpMethod.GET, "/api/billing/" + flatSeptemberBill, null));
        assertEquals(HttpStatus.FORBIDDEN, status(tenant, HttpMethod.GET, "/api/payments/bill/" + flatSeptemberBill, null));
        assertEquals(HttpStatus.OK, status(login(OWNER2), HttpMethod.GET, "/api/billing/" + flatSeptemberBill, null));
        assertEquals(HttpStatus.OK, status(login(VIEWER), HttpMethod.GET, "/api/billing/" + flatSeptemberBill, null), "finance viewer");
        // Another society's admin cannot open the bill by guessing its id.
        assertEquals(HttpStatus.NOT_FOUND, status(login(ADMIN_B), HttpMethod.GET, "/api/billing/" + flatSeptemberBill, null));
    }

    /** Description → amount, in printed order. */
    @SuppressWarnings("unchecked")
    private static Map<String, String> lines(Map<String, Object> bill) {
        Map<String, String> out = new LinkedHashMap<>();
        for (Map<String, Object> d : (List<Map<String, Object>>) bill.get("details")) {
            out.put((String) d.get("description"), String.valueOf(d.get("total")));
        }
        return out;
    }
}
