package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.OnboardSocietyRequestDto;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.HousingComplexRepository;
import com.example.metermestrobackend.repository.RealEstateCompanyRepository;
import com.example.metermestrobackend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Platform-level (SUPER_ADMIN) operations that span tenants. The super-admin bypasses the tenant
 * filter, so these methods read/write across societies — this is the only place that is allowed to.
 */
@Service
public class PlatformService {

    private final RealEstateCompanyRepository companyRepository;
    private final HousingComplexRepository complexRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public PlatformService(RealEstateCompanyRepository companyRepository,
                           HousingComplexRepository complexRepository,
                           UserRepository userRepository,
                           PasswordEncoder passwordEncoder) {
        this.companyRepository = companyRepository;
        this.complexRepository = complexRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Provision a new society: its legal/billing company, the housing complex (the tenant), and
     * its first SOCIETY_ADMIN. Returns the created complex (whose id is the society's tenant id).
     */
    @Transactional
    public HousingComplex onboardSociety(OnboardSocietyRequestDto req) {
        if (userRepository.existsByEmail(req.getAdminEmail())) {
            throw new IllegalArgumentException("A user already exists with email " + req.getAdminEmail());
        }

        RealEstateCompany company = new RealEstateCompany();
        company.setName(req.getCompanyName());
        company.setGstin(req.getGstin());
        company.setPan(req.getPan());
        company.setRegnNo(req.getRegnNo());
        company.setAddress(req.getAddress());
        company = companyRepository.save(company);

        HousingComplex complex = new HousingComplex();
        complex.setName(req.getSocietyName());
        complex.setAddress(req.getAddress());
        complex.setState(req.getState());
        complex.setStateCode(req.getStateCode());
        complex.setRealEstateCompany(company);
        complex = complexRepository.save(complex); // id becomes the society's tenant id

        User admin = new User();
        admin.setName(req.getAdminName());
        admin.setEmail(req.getAdminEmail());
        admin.setPassword(passwordEncoder.encode(req.getAdminPassword()));
        admin.setRole(User.Role.SOCIETY_ADMIN);
        admin.setStatus(User.Status.ACTIVE);
        admin.setSocietyId(complex.getId()); // explicitly scoped to the new society
        userRepository.save(admin);

        return complex;
    }

    /** All societies in the platform (SUPER_ADMIN bypasses the tenant filter, so this returns all). */
    public List<HousingComplex> listAllSocieties() {
        return complexRepository.findAll();
    }
}
