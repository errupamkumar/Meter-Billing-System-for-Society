package com.example.metermestrobackend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "global_settings")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class GlobalSettings {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Tenant key: the {@link HousingComplex} (society) these settings belong to.
     * A row with {@code null} societyId acts as the platform-wide default fallback.
     */
    @Column(name = "societyId")
    private String societyId;

    @Column(name = "gst_rate")
    private double gstRate;

    @Column(name = "late_fee_percentage")
    private double lateFeePercentage;

    @Column(name = "payment_gateway_enabled")
    private boolean paymentGatewayEnabled;

    @Column(name = "electricity_rate")
    private double electricityRate;

    @Column(name = "reminder_days_before_due_date")
    private int reminderDaysBeforeDueDate;

    @Column(name = "default_due_days_offset")
    private int defaultDueDaysOffset;
}