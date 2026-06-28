package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.GlobalSettings;
import com.example.metermestrobackend.repository.GlobalSettingsRepository;
import com.example.metermestrobackend.security.TenantContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

// Placeholder for Global Settings
// In a real app, this would likely fetch settings from a database table or config file.
@Service
public class GlobalSettingsService {
    private static final Logger log = LoggerFactory.getLogger(GlobalSettingsService.class);

    @Autowired
    private GlobalSettingsRepository globalSettingsRepository;

    // --- Mock Implementation ---
    /*private GlobalBillingSettings currentSettings = new GlobalBillingSettings(
            new BigDecimal("18.00"), // GST Rate 18%
            new BigDecimal("5.00"),  // Late Fee 5%
            15, // Default due days offset
            3 // Reminder days before due date
    );*/

    /*public GlobalBillingSettings getCurrentSettings() {
        // In a real app, fetch from DB/config source
        return currentSettings;
    }*/

    /**
     * Settings for the society of the current request (resolved from {@link TenantContext}).
     * Used by request-scoped callers such as the billing engine and the settings controller.
     */
    public GlobalSettings getGlobalSettings() {
        return getGlobalSettings(TenantContext.getSocietyId());
    }

    /**
     * Settings for an explicit society. Resolution order:
     * society-specific row → platform-default row (societyId IS NULL) → built-in defaults.
     * Use this overload from non-request threads (e.g. schedulers) where no tenant is on the thread.
     */
    public GlobalSettings getGlobalSettings(String societyId) {
        if (societyId != null) {
            Optional<GlobalSettings> societySettings = globalSettingsRepository.findFirstBySocietyId(societyId);
            if (societySettings.isPresent()) {
                return societySettings.get();
            }
        }
        return globalSettingsRepository.findFirstBySocietyIdIsNull()
                .orElseGet(() -> buildDefaults(societyId));
    }

    private GlobalSettings buildDefaults(String societyId) {
        GlobalSettings defaults = new GlobalSettings();
        defaults.setSocietyId(societyId);
        defaults.setGstRate(0.0);
        defaults.setLateFeePercentage(0.0);
        defaults.setPaymentGatewayEnabled(false);
        defaults.setElectricityRate(0.0);
        return defaults;
    }

    /**
     * Save settings for the society of the current request. Each society has at most one
     * settings row; SUPER_ADMIN (null society) edits the platform-default row.
     */
    @Transactional
    public GlobalSettings saveGlobalSettings(GlobalSettings settingsFromRequest) {
        String societyId = TenantContext.getSocietyId();
        log.info("Saving settings for society {}. Incoming electricity rate: {}", societyId, settingsFromRequest.getElectricityRate());

        Optional<GlobalSettings> existing = societyId != null
                ? globalSettingsRepository.findFirstBySocietyId(societyId)
                : globalSettingsRepository.findFirstBySocietyIdIsNull();

        GlobalSettings settingsRecord = existing.orElseGet(() -> {
            log.info("No existing settings row for society {}. Creating one.", societyId);
            GlobalSettings newRecord = new GlobalSettings();
            newRecord.setId(null);
            newRecord.setSocietyId(societyId);
            return newRecord;
        });

        // Update fields from the incoming request (societyId is owned by the tenant context, not the payload)
        settingsRecord.setGstRate(settingsFromRequest.getGstRate());
        settingsRecord.setLateFeePercentage(settingsFromRequest.getLateFeePercentage());
        settingsRecord.setPaymentGatewayEnabled(settingsFromRequest.isPaymentGatewayEnabled());
        settingsRecord.setElectricityRate(settingsFromRequest.getElectricityRate());
        settingsRecord.setReminderDaysBeforeDueDate(settingsFromRequest.getReminderDaysBeforeDueDate());
        settingsRecord.setDefaultDueDaysOffset(settingsFromRequest.getDefaultDueDaysOffset());

        GlobalSettings savedSettings = globalSettingsRepository.save(settingsRecord);
        log.info("Settings saved for society {}. ID: {}, Electricity Rate: {}", societyId, savedSettings.getId(), savedSettings.getElectricityRate());
        return savedSettings;
    }
    /*public void updateSettings(GlobalBillingSettings newSettings) {
        // In a real app, save to DB/config source
        this.currentSettings = newSettings;
        // Add validation
    }*/

    // --- Data Structure ---
    /*public record GlobalBillingSettings(
            BigDecimal gstRate,
            BigDecimal lateFeePercentage,
            int defaultDueDaysOffset, // Number of days after bill generation date
            int reminderDaysBeforeDueDate // Number of days before due date to send reminder
            // Add other settings as needed

    ) {}*/

}