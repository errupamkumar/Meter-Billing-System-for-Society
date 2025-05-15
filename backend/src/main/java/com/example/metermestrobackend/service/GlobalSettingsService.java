package com.example.metermestrobackend.service;

import com.example.metermestrobackend.controller.BuildingController;
import com.example.metermestrobackend.model.GlobalSettings;
import com.example.metermestrobackend.repository.GlobalSettingsRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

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

    public GlobalSettings getGlobalSettings() {
        // There should only be one row for global settings.
        // Find the first one or create a new one if none exists.
        return globalSettingsRepository.findAll()
                .stream()
                .findFirst()
                .orElseGet(() -> {
                    // Create default settings if none exist
                    GlobalSettings defaultSettings = new GlobalSettings();
                    defaultSettings.setGstRate(0.0);
                    defaultSettings.setLateFeePercentage(0.0);
                    defaultSettings.setPaymentGatewayEnabled(false);
                    defaultSettings.setElectricityRate(0.0); // Default electricity rate
                    // You might want to save this default settings row immediately
                    // return globalSettingsRepository.save(defaultSettings); // Uncomment if you want to save default immediately
                    return defaultSettings;
                });
    }

    @Transactional
    public GlobalSettings saveGlobalSettings(GlobalSettings settingsFromRequest) {
        log.info("Attempting to save global settings. Incoming electricity rate: {}", settingsFromRequest.getElectricityRate());

        GlobalSettings settingsRecord = globalSettingsRepository.findAll().stream().findFirst()
                .orElseGet(() -> {
                    log.info("No existing global settings record found. Creating a new one.");
                    GlobalSettings newRecord = new GlobalSettings();
                    // If creating new, set ID to null if it's auto-generated (e.g., IDENTITY)
                    // If ID is manually managed (e.g. always 1L), handle accordingly.
                    // Assuming IDENTITY for now.
                    newRecord.setId(null);
                    return newRecord;
                });

        // Update fields from the incoming request
        settingsRecord.setGstRate(settingsFromRequest.getGstRate());
        settingsRecord.setLateFeePercentage(settingsFromRequest.getLateFeePercentage());
        settingsRecord.setPaymentGatewayEnabled(settingsFromRequest.isPaymentGatewayEnabled());
        settingsRecord.setElectricityRate(settingsFromRequest.getElectricityRate());
        settingsRecord.setReminderDaysBeforeDueDate(settingsFromRequest.getReminderDaysBeforeDueDate());
        settingsRecord.setDefaultDueDaysOffset(settingsFromRequest.getDefaultDueDaysOffset());

        GlobalSettings savedSettings = globalSettingsRepository.save(settingsRecord);
        log.info("Global settings saved successfully. ID: {}, Electricity Rate: {}", savedSettings.getId(), savedSettings.getElectricityRate());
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