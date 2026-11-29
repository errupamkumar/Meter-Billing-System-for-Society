package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.Unit;
import com.example.metermestrobackend.model.UnitChargeOverride;
import com.example.metermestrobackend.repository.BillItemConfigRepository;
import com.example.metermestrobackend.repository.UnitChargeOverrideRepository;
import com.example.metermestrobackend.repository.UnitRepository;
import com.example.metermestrobackend.security.TenantContext;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/** Unit-specific amounts for a charge head (parking slots, exemptions). */
@Service
public class UnitChargeService {

    public record OverrideDto(String id, String unitId, String billItemConfigId, BigDecimal amount, boolean excluded, String note) {}

    public record OverrideRequest(String unitId, String billItemConfigId, BigDecimal amount, boolean excluded, String note) {}

    private final UnitChargeOverrideRepository repository;
    private final UnitRepository units;
    private final BillItemConfigRepository configs;

    public UnitChargeService(UnitChargeOverrideRepository repository, UnitRepository units, BillItemConfigRepository configs) {
        this.repository = repository;
        this.units = units;
        this.configs = configs;
    }

    @Transactional(readOnly = true)
    public List<OverrideDto> forHead(String configId) {
        return repository.findBySocietyIdAndBillItemConfigId(society(), configId).stream().map(UnitChargeService::toDto).toList();
    }

    @Transactional
    public OverrideDto save(OverrideRequest r) {
        String society = society();
        Unit unit = units.findById(r.unitId()).filter(u -> society.equals(u.getSocietyId()))
                .orElseThrow(() -> new EntityNotFoundException("Unit not found"));
        BillItemConfig head = configs.findById(r.billItemConfigId())
                .filter(c -> c.getHousingComplex() == null || society.equals(c.getHousingComplex().getId()))
                .orElseThrow(() -> new EntityNotFoundException("Charge head not found"));
        if (!r.excluded() && (r.amount() == null || r.amount().signum() < 0)) {
            throw new IllegalArgumentException("Enter an amount of zero or more, or mark the unit as not charged.");
        }
        UnitChargeOverride o = repository.findBySocietyIdAndUnitIdAndBillItemConfigId(society, unit.getId(), head.getId())
                .orElseGet(UnitChargeOverride::new);
        o.setSocietyId(society);
        o.setUnitId(unit.getId());
        o.setBillItemConfigId(head.getId());
        o.setExcluded(r.excluded());
        o.setAmount(r.excluded() ? null : r.amount().setScale(2, java.math.RoundingMode.HALF_UP));
        o.setNote(r.note() == null || r.note().isBlank() ? null : r.note().trim());
        return toDto(repository.save(o));
    }

    @Transactional
    public void delete(String id) {
        UnitChargeOverride o = repository.findById(id).filter(x -> society().equals(x.getSocietyId()))
                .orElseThrow(() -> new EntityNotFoundException("Unit charge not found"));
        repository.delete(o);
    }

    private static OverrideDto toDto(UnitChargeOverride o) {
        return new OverrideDto(o.getId(), o.getUnitId(), o.getBillItemConfigId(), o.getAmount(), o.isExcluded(), o.getNote());
    }

    private static String society() {
        String s = TenantContext.getSocietyId();
        if (s == null) throw new IllegalArgumentException("Unit charges belong to a society.");
        return s;
    }
}
