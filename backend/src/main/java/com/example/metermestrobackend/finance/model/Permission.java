package com.example.metermestrobackend.finance.model;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * Finance permissions. Each role has defaults; admins can override them per society
 * (RolePermission). Society admins always hold every permission so they cannot lock themselves out.
 */
public enum Permission {
    FINANCE_VIEW("See the finance dashboard"),
    INVOICE_CREATE("Create and edit draft invoices"),
    INVOICE_APPROVE("Issue and cancel invoices"),
    PAYMENT_RECORD("Record receipts and vendor payments"),
    EXPENSE_CREATE("Record expenses"),
    EXPENSE_APPROVE("Record expenses above the approval limit, cancel expenses"),
    PARTY_MANAGE("Manage customers and vendors"),
    JOURNAL_POST("Post and cancel journal vouchers"),
    ACCOUNTS_MANAGE("Manage the chart of accounts and opening balances"),
    REPORTS_VIEW("View financial reports and ledgers"),
    BILLING_CONFIGURE("Configure maintenance charges, unit charges, bill format and rules"),
    BILL_GENERATE("Generate maintenance bills"),
    SETTINGS_MANAGE("Change finance settings, dashboard and permissions");

    private final String label;

    Permission(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    /**
     * Maintenance-billing permissions (collections, receipts, charge heads, bill generation). They work
     * even when the society switches the accounting module off, because maintenance billing is a core
     * module of its own (Admin → Society → Modules → Billing).
     */
    public static final Set<Permission> MAINTENANCE = EnumSet.of(FINANCE_VIEW, PAYMENT_RECORD, BILLING_CONFIGURE, BILL_GENERATE);

    /** Roles whose permissions can be configured, in display order. */
    public static final String[] CONFIGURABLE_ROLES = {"ACCOUNTANT", "BILLING_USER", "VIEWER", "STAFF"};

    public static final Map<String, Set<Permission>> DEFAULTS = Map.of(
            "ACCOUNTANT", EnumSet.complementOf(EnumSet.of(SETTINGS_MANAGE)),
            "BILLING_USER", EnumSet.of(FINANCE_VIEW, INVOICE_CREATE, PAYMENT_RECORD, EXPENSE_CREATE, PARTY_MANAGE, BILL_GENERATE),
            "VIEWER", EnumSet.of(FINANCE_VIEW, REPORTS_VIEW),
            "STAFF", EnumSet.noneOf(Permission.class));

    /** Roles that always hold every permission. */
    public static boolean isFullAccess(String role) {
        return "ADMIN".equals(role) || "SOCIETY_ADMIN".equals(role) || "SUPER_ADMIN".equals(role);
    }
}
