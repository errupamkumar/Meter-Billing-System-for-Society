package com.example.metermestrobackend.tenancy;

/**
 * The toggleable modules a society can enable or disable. The frontend renders navigation from
 * the set of enabled features, and feature-gated endpoints can check these too.
 *
 * <p>New modules (visitor management, facility maintenance, governance, accounting, …) are added
 * here as they are built. Unless a society has an explicit override, every feature defaults to
 * enabled (see {@link com.example.metermestrobackend.service.SocietyFeatureService}).</p>
 */
public enum FeatureKey {
    BILLING,        // utility / maintenance billing + ledger
    METER_READINGS, // meter registry and reading capture
    PAYMENTS,       // payment recording (gateway later)
    NOTIFICATIONS,  // central notifications / notice board
    SUPPORT,        // support tickets
    BOOKINGS,       // amenity & community-hall booking (Phase 1)
    SOCIAL,         // community social channels (Phase 1)
    ACCOUNTING      // finance portal: invoices, expenses, accounting, financial reports
}
