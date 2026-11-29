package com.example.metermestrobackend.security;

import com.example.metermestrobackend.finance.service.PermissionService;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.BillRepository;
import com.example.metermestrobackend.repository.MeterRepository;
import com.example.metermestrobackend.repository.UnitResidentRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Record-level access rules used in {@code @PreAuthorize("@access....")}: office roles (admin, staff,
 * finance users with "See the finance dashboard") may see any unit in their society; a resident only
 * the units they live in. Tenant isolation between societies is enforced separately (TenantEntityListener).
 */
@Component("access")
public class AccessPolicy {

    private final UnitResidentRepository unitResidents;
    private final BillRepository bills;
    private final MeterRepository meters;
    private final PermissionService perm;

    public AccessPolicy(UnitResidentRepository unitResidents, BillRepository bills, MeterRepository meters, PermissionService perm) {
        this.unitResidents = unitResidents;
        this.bills = bills;
        this.meters = meters;
        this.perm = perm;
    }

    /** Admin, staff, or a finance user who may see the books. */
    public boolean isOffice() {
        User u = SecurityUtils.getCurrentUser();
        if (u == null) return false;
        return switch (u.getRole()) {
            case SUPER_ADMIN, SOCIETY_ADMIN, ADMIN, STAFF -> true;
            case RESIDENT -> false;
            default -> perm.billing("FINANCE_VIEW");
        };
    }

    @Transactional(readOnly = true)
    public boolean canViewUnit(String unitId) {
        if (isOffice()) return true;
        User u = SecurityUtils.getCurrentUser();
        return u != null && u.getRole() == User.Role.RESIDENT && unitId != null
                && unitResidents.findByUnitIdAndUserId(unitId, u.getId()).isPresent();
    }

    /**
     * The bill is always loaded, so a bill of another society is refused by the tenant guard (404)
     * even for office roles; a missing bill passes here and the endpoint answers 404 itself.
     */
    @Transactional(readOnly = true)
    public boolean canViewBill(String billId) {
        if (billId == null) return false;
        var bill = bills.findById(billId);
        if (isOffice()) return true;
        return bill.map(b -> b.getUnit() != null && canViewUnit(b.getUnit().getId())).orElse(true);
    }

    @Transactional(readOnly = true)
    public boolean canViewMeter(String meterId) {
        if (meterId == null) return false;
        var meter = meters.findById(meterId);
        if (isOffice()) return true;
        return meter.map(m -> m.getUnit() != null && canViewUnit(m.getUnit().getId())).orElse(true);
    }

    /** The signed-in user themselves, or an office role. */
    public boolean isSelfOrOffice(String userId) {
        User u = SecurityUtils.getCurrentUser();
        return isOffice() || (u != null && u.getId().equals(userId));
    }
}
