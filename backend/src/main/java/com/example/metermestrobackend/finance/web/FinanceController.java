package com.example.metermestrobackend.finance.web;

import com.example.metermestrobackend.finance.dto.FinanceDtos.*;
import com.example.metermestrobackend.finance.model.Permission;
import com.example.metermestrobackend.finance.service.*;
import com.example.metermestrobackend.repository.HousingComplexRepository;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/** Who am I in finance, configuration, permissions and the maintenance-billing sync. */
@RestController
@RequestMapping("/api/finance")
public class FinanceController {

    private final PermissionService perm;
    private final FinanceSettingsService settings;
    private final MaintenanceSyncService sync;
    private final AccountService accounts;
    private final HousingComplexRepository complexes;

    public FinanceController(PermissionService perm, FinanceSettingsService settings, MaintenanceSyncService sync, AccountService accounts,
                             HousingComplexRepository complexes) {
        this.perm = perm;
        this.settings = settings;
        this.sync = sync;
        this.accounts = accounts;
        this.complexes = complexes;
    }

    @GetMapping("/me")
    public MeDto me() {
        var s = settings.entity();
        List<String> granted = perm.mine().stream().map(Enum::name).toList();
        Organisation org = complexes.findById(FinanceContext.society()).map(c -> {
            var co = c.getRealEstateCompany();
            return new Organisation(c.getName(), c.getAddress(), c.getState(), c.getStateCode(), co == null ? null : co.getName(),
                    co == null ? null : co.getAddress(), co == null ? null : co.getGstin(), co == null ? null : co.getPan());
        }).orElse(null);
        List<String> billing = perm.billingMine().stream().map(Enum::name).toList();
        return new MeDto(FinanceContext.role(), FinanceContext.userName(), granted, settings.modules(s), s.isInvoiceApprovalRequired(), org,
                billing, perm.moduleEnabled());
    }

    @GetMapping("/settings")
    @PreAuthorize("@perm.has('FINANCE_VIEW')")
    public SettingsDto getSettings() {
        return settings.get();
    }

    @PutMapping("/settings")
    @PreAuthorize("@perm.has('SETTINGS_MANAGE')")
    public SettingsDto updateSettings(@Valid @RequestBody SettingsDto body) {
        return settings.update(body);
    }

    @GetMapping("/permissions")
    @PreAuthorize("@perm.has('SETTINGS_MANAGE')")
    public PermissionMatrix permissions() {
        return toMatrix(perm.matrix());
    }

    @PutMapping("/permissions")
    @PreAuthorize("@perm.has('SETTINGS_MANAGE')")
    public PermissionMatrix setPermission(@Valid @RequestBody SetPermission body) {
        return toMatrix(perm.set(body.role(), Permission.valueOf(body.permission()), body.granted()));
    }

    @PostMapping("/permissions/reset")
    @PreAuthorize("@perm.has('SETTINGS_MANAGE')")
    public PermissionMatrix resetPermissions() {
        return toMatrix(perm.resetDefaults());
    }

    /** Posts maintenance bills and payments that are not in the books yet (safe to run any time). */
    @PostMapping("/sync")
    @PreAuthorize("@perm.has('JOURNAL_POST')")
    public MaintenanceSyncService.SyncResult syncMaintenance() {
        accounts.ensureChart();
        return sync.sync();
    }

    private static PermissionMatrix toMatrix(Map<String, Map<Permission, Boolean>> m) {
        List<PermissionInfo> infos = Arrays.stream(Permission.values()).map(p -> new PermissionInfo(p.name(), p.label())).toList();
        Map<String, Map<String, Boolean>> grants = new LinkedHashMap<>();
        m.forEach((role, row) -> {
            Map<String, Boolean> r = new LinkedHashMap<>();
            row.forEach((p, g) -> r.put(p.name(), g));
            grants.put(role, r);
        });
        return new PermissionMatrix(infos, List.of(Permission.CONFIGURABLE_ROLES), grants);
    }
}
