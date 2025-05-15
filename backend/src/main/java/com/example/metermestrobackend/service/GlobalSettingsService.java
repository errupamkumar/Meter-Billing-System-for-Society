package com.example.metermestrobackend.service;

import org.springframework.stereotype.Service;
import java.math.BigDecimal;

// Placeholder for Global Settings
// In a real app, this would likely fetch settings from a database table or config file.
@Service
public class GlobalSettingsService {

    // --- Mock Implementation ---
    private GlobalBillingSettings currentSettings = new GlobalBillingSettings(
            new BigDecimal("18.00"), // GST Rate 18%
            new BigDecimal("5.00"),  // Late Fee 5%
            15, // Default due days offset
            3 // Reminder days before due date
    );

    public GlobalBillingSettings getCurrentSettings() {
        // In a real app, fetch from DB/config source
        return currentSettings;
    }

    public void updateSettings(GlobalBillingSettings newSettings) {
        // In a real app, save to DB/config source
        this.currentSettings = newSettings;
        // Add validation
    }

    // --- Data Structure ---
    public record GlobalBillingSettings(
            BigDecimal gstRate,
            BigDecimal lateFeePercentage,
            int defaultDueDaysOffset, // Number of days after bill generation date
            int reminderDaysBeforeDueDate // Number of days before due date to send reminder
            // Add other settings as needed

    ) {}

}