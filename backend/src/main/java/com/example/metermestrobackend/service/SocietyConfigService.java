package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.SocietyBranding;
import com.example.metermestrobackend.model.SocietyFeature;
import com.example.metermestrobackend.repository.SocietyBrandingRepository;
import com.example.metermestrobackend.repository.SocietyFeatureRepository;
import com.example.metermestrobackend.security.TenantContext;
import com.example.metermestrobackend.tenancy.FeatureKey;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.Map;

/**
 * Resolves per-society configuration: which modules are enabled and the society's branding.
 * Features default to enabled unless an explicit override row disables them, so a brand-new
 * society works out of the box while still being fully customizable.
 */
@Service
public class SocietyConfigService {

    private final SocietyFeatureRepository featureRepository;
    private final SocietyBrandingRepository brandingRepository;

    public SocietyConfigService(SocietyFeatureRepository featureRepository,
                                SocietyBrandingRepository brandingRepository) {
        this.featureRepository = featureRepository;
        this.brandingRepository = brandingRepository;
    }

    /** Effective enabled-state for every feature for the current society (defaults to enabled). */
    public Map<FeatureKey, Boolean> getEnabledFeatures() {
        Map<FeatureKey, Boolean> result = new EnumMap<>(FeatureKey.class);
        for (FeatureKey key : FeatureKey.values()) {
            result.put(key, true); // default-on
        }
        String societyId = TenantContext.getSocietyId();
        if (societyId != null) {
            for (SocietyFeature override : featureRepository.findBySocietyId(societyId)) {
                result.put(override.getFeatureKey(), override.isEnabled());
            }
        }
        return result;
    }

    /** Enable or disable a single feature for the current society (upsert). */
    @Transactional
    public void setFeature(FeatureKey key, boolean enabled) {
        String societyId = TenantContext.getSocietyId();
        if (societyId == null) {
            throw new IllegalStateException("No society in context; a society admin must perform this action.");
        }
        SocietyFeature feature = featureRepository.findBySocietyIdAndFeatureKey(societyId, key)
                .orElseGet(() -> {
                    SocietyFeature f = new SocietyFeature();
                    f.setSocietyId(societyId);
                    f.setFeatureKey(key);
                    return f;
                });
        feature.setEnabled(enabled);
        featureRepository.save(feature);
    }

    /** Branding for the current society, or null if none has been configured. */
    public SocietyBranding getBranding() {
        String societyId = TenantContext.getSocietyId();
        if (societyId == null) {
            return null;
        }
        return brandingRepository.findBySocietyId(societyId).orElse(null);
    }

    /** Create or update branding for the current society. */
    @Transactional
    public SocietyBranding saveBranding(SocietyBranding incoming) {
        String societyId = TenantContext.getSocietyId();
        if (societyId == null) {
            throw new IllegalStateException("No society in context; a society admin must perform this action.");
        }
        SocietyBranding branding = brandingRepository.findBySocietyId(societyId)
                .orElseGet(SocietyBranding::new);
        branding.setSocietyId(societyId);
        branding.setDisplayName(incoming.getDisplayName());
        branding.setLogoUrl(incoming.getLogoUrl());
        branding.setPrimaryColor(incoming.getPrimaryColor());
        branding.setSecondaryColor(incoming.getSecondaryColor());
        branding.setAccentColor(incoming.getAccentColor());
        return brandingRepository.save(branding);
    }
}
