package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.BillingProfileDto;
import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.BillingProfile;
import com.example.metermestrobackend.repository.BillItemConfigRepository;
import com.example.metermestrobackend.repository.BillingProfileRepository;
import com.example.metermestrobackend.security.TenantContext;
import com.example.metermestrobackend.service.billing.BillMath;
import com.example.metermestrobackend.service.billing.BillNumberFormat;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Reads and saves a society's billing profile; unsaved societies get the defaults. */
@Service
public class BillingProfileService {

    private final BillingProfileRepository repository;
    private final BillItemConfigRepository configs;

    public BillingProfileService(BillingProfileRepository repository, BillItemConfigRepository configs) {
        this.repository = repository;
        this.configs = configs;
    }

    /** The profile used when billing a society (defaults when none is saved; never written here). */
    @Transactional(readOnly = true)
    public BillingProfile forSociety(String societyId) {
        if (societyId == null) return new BillingProfile();
        return repository.findBySocietyId(societyId).orElseGet(() -> {
            BillingProfile p = new BillingProfile();
            p.setSocietyId(societyId);
            return p;
        });
    }

    @Transactional(readOnly = true)
    public BillingProfileDto mine() {
        return toDto(forSociety(currentSociety()));
    }

    @Transactional
    public BillingProfileDto update(BillingProfileDto d) {
        String error = BillNumberFormat.validate(d.billNumberFormat());
        if (error != null) throw new IllegalArgumentException(error);
        String society = currentSociety();
        BillingProfile p = repository.findBySocietyId(society).orElseGet(() -> {
            BillingProfile n = new BillingProfile();
            n.setSocietyId(society);
            return n;
        });
        p.setBillNumberFormat(d.billNumberFormat().trim());
        p.setBillNumberPrefix(blank(d.billNumberPrefix()));
        p.setBillNumberPadding(d.billNumberPadding());
        p.setFyStartMonth(d.fyStartMonth());
        p.setBillDateRule(BillingProfile.DateRule.valueOf(d.billDateRule()));
        p.setDueRule(BillingProfile.DueRule.valueOf(d.dueRule()));
        p.setDueDayOfMonth(d.dueDayOfMonth());
        p.setInterestMethod(BillingProfile.InterestMethod.valueOf(d.interestMethod()));
        p.setInterestRateAnnual(d.interestRateAnnual());
        p.setInterestFixedAmount(d.interestFixedAmount());
        p.setInterestGraceDays(d.interestGraceDays());
        p.setInterestLabel(d.interestLabel().trim());
        p.setInterestRounding(BillingProfile.Rounding.valueOf(d.interestRounding()));
        p.setGstApplicable(d.gstApplicable());
        p.setLineRounding(BillingProfile.Rounding.valueOf(d.lineRounding()));
        p.setTotalRounding(BillingProfile.Rounding.valueOf(d.totalRounding()));
        p.setLayout(BillingProfile.Layout.valueOf(d.layout()));
        p.setBillTitle(d.billTitle().trim());
        p.setRegistrationNumber(blank(d.registrationNumber()));
        p.setUnitLabel(d.unitLabel().trim());
        p.setCommercialUnitLabel(d.commercialUnitLabel().trim());
        p.setShowZeroLines(d.showZeroLines());
        p.setNotes(blank(d.notes()));
        p.setPayeeName(blank(d.payeeName()));
        p.setBankDetails(blank(d.bankDetails()));
        p.setSignatoryFor(blank(d.signatoryFor()));
        p.setSignatoryTitle(blank(d.signatoryTitle()));
        p.setFooterNote(blank(d.footerNote()));
        p.setMaxInterestRateAnnual(d.maxInterestRateAnnual());
        p.setMaxPercentOfHead(d.maxPercentOfHead());
        return toDto(repository.save(p));
    }

    /** Compliance and consistency checks shown on the settings screen. They never block saving. */
    public List<String> warnings(BillingProfile p) {
        List<String> out = new ArrayList<>();
        boolean usesRate = p.getInterestMethod() == BillingProfile.InterestMethod.ANNUAL_RATE_MONTHLY
                || p.getInterestMethod() == BillingProfile.InterestMethod.ANNUAL_RATE_DAILY;
        if (usesRate && p.getMaxInterestRateAnnual().signum() > 0 && p.getInterestRateAnnual().compareTo(p.getMaxInterestRateAnnual()) > 0) {
            out.add("Interest of " + plain(p.getInterestRateAnnual()) + "% a year is above the limit you set (" + plain(p.getMaxInterestRateAnnual())
                    + "%). Check your bye-laws and the state's co-operative society rules.");
        }
        if (usesRate && p.getInterestRateAnnual().compareTo(new BigDecimal("12")) > 0) {
            out.add("Maharashtra's 2026 co-operative society rules cap default interest at 12% simple a year; older bye-laws allow 21%. Confirm the rate your general body approved.");
        }
        if (p.getDueRule() == BillingProfile.DueRule.DAY_OF_MONTH && p.getBillDateRule() == BillingProfile.DateRule.GENERATION_DATE) {
            out.add("Bills are dated when they are generated but due on a fixed day; a bill generated after that day becomes due next month.");
        }
        String society = p.getSocietyId();
        if (society != null) {
            List<BillItemConfig> heads = configs.findAll().stream()
                    .filter(c -> c.getHousingComplex() == null || society.equals(c.getHousingComplex().getId())).toList();
            Map<String, BillItemConfig> byId = heads.stream().collect(Collectors.toMap(BillItemConfig::getId, Function.identity(), (a, b) -> a));
            for (BillItemConfig c : heads) {
                if (c.getCalculationBasis() == BillItemConfig.CalculationBasis.PERCENT_OF_HEAD && p.getMaxPercentOfHead().signum() > 0
                        && c.getRate().compareTo(p.getMaxPercentOfHead()) > 0) {
                    BillItemConfig base = byId.get(c.getBaseConfigId());
                    out.add(c.getDescription() + " is " + plain(c.getRate()) + "% of " + (base == null ? "another charge" : base.getDescription())
                            + ", above the " + plain(p.getMaxPercentOfHead()) + "% limit (Maharashtra caps non-occupancy charges at 10% of service charges).");
                }
                if (!p.isGstApplicable() && c.isTaxable() && (c.getValidUntil() == null || !c.getValidUntil().isBefore(LocalDate.now()))) {
                    out.add("GST is switched off for this society, so \"" + c.getDescription() + "\" is billed without GST even though it is marked taxable.");
                    break;
                }
            }
        }
        return out;
    }

    public BillingProfileDto toDto(BillingProfile p) {
        String sample = BillNumberFormat.format(p.getBillNumberFormat(), p.getBillNumberPrefix(), LocalDate.now(), p.getFyStartMonth(), "A-101", 1, p.getBillNumberPadding());
        return new BillingProfileDto(p.getBillNumberFormat(), p.getBillNumberPrefix(), p.getBillNumberPadding(), p.getFyStartMonth(),
                p.getBillDateRule().name(), p.getDueRule().name(), p.getDueDayOfMonth(), p.getInterestMethod().name(), p.getInterestRateAnnual(),
                p.getInterestFixedAmount(), p.getInterestGraceDays(), p.getInterestLabel(), p.getInterestRounding().name(), p.isGstApplicable(),
                p.getLineRounding().name(), p.getTotalRounding().name(), p.getLayout().name(), p.getBillTitle(), p.getRegistrationNumber(),
                p.getUnitLabel(), p.getCommercialUnitLabel(), p.isShowZeroLines(), p.getNotes(), p.getPayeeName(), p.getBankDetails(),
                p.getSignatoryFor(), p.getSignatoryTitle(), p.getFooterNote(), p.getMaxInterestRateAnnual(), p.getMaxPercentOfHead(),
                sample, warnings(p));
    }

    /** "Interest@21%" for a profile. */
    public static String interestLabel(BillingProfile p) {
        return BillMath.interestLabel(p.getInterestLabel(), p.getInterestRateAnnual());
    }

    private static String currentSociety() {
        String s = TenantContext.getSocietyId();
        if (s == null) throw new IllegalArgumentException("Billing rules belong to a society. Sign in with a society account.");
        return s;
    }

    private static String blank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String plain(BigDecimal v) {
        return v.stripTrailingZeros().toPlainString();
    }
}
