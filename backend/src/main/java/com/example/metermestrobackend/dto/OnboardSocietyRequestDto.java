package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

/**
 * Payload for a SUPER_ADMIN to onboard a new society in one call. Provisions the legal/billing
 * entity (company), the society (housing complex = tenant), and its first society administrator.
 */
@Data
public class OnboardSocietyRequestDto {

    // Society (HousingComplex / tenant)
    @NotEmpty(message = "Society name is required.")
    private String societyName;
    private String address;
    private String state;
    private String stateCode;

    // Legal / billing entity (RealEstateCompany)
    @NotEmpty(message = "Company name is required.")
    private String companyName;
    private String gstin;
    private String pan;
    private String regnNo;

    // First society administrator
    @NotEmpty(message = "Admin name is required.")
    private String adminName;
    @NotEmpty(message = "Admin email is required.")
    @Email(message = "Admin email must be valid.")
    private String adminEmail;
    @NotEmpty(message = "Admin password is required.")
    private String adminPassword;
}
