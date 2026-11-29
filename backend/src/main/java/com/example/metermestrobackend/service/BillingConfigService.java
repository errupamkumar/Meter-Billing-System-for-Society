package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.CreateBillItemConfigDto;
import com.example.metermestrobackend.dto.UpdateBillItemConfigDto;
import com.example.metermestrobackend.mapper.BillItemConfigMapper;
import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.repository.BillItemConfigRepository;
import com.example.metermestrobackend.repository.BillDetailsLineItemRepository; // Import repository
import com.example.metermestrobackend.repository.HousingComplexRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class BillingConfigService {

    private static final Logger log = LoggerFactory.getLogger(BillingConfigService.class);


    @Autowired
    private BillItemConfigRepository billItemConfigRepository;

    @Autowired
    private BillDetailsLineItemRepository billDetailsLineItemRepository; // Inject repository

    @Autowired
    private HousingComplexRepository housingComplexRepository; // Needed to link complex ID

    @Autowired
    private BillItemConfigMapper billItemConfigMapper; // Use mapper for conversion

    public List<BillItemConfig> getAllConfigs() {
        return billItemConfigRepository.findAllByOrderByDisplayOrderAsc();
    }

    public Optional<BillItemConfig> getConfigById(String id) {
        return billItemConfigRepository.findById(id);
    }

    @Transactional
    public BillItemConfig createConfig(CreateBillItemConfigDto createDto) {
        BillItemConfig config = billItemConfigMapper.createDtoToEntity(createDto);

        // Handle HousingComplex relationship
        if (createDto.getHousingComplexId() != null) {
            HousingComplex complex = housingComplexRepository.findById(createDto.getHousingComplexId())
                    .orElseThrow(() -> new EntityNotFoundException("HousingComplex not found with ID: " + createDto.getHousingComplexId()));
            config.setHousingComplex(complex);
        } else {
            config.setHousingComplex(null);
        }

        validate(config);
        return billItemConfigRepository.save(config);
    }

    /**
     * Rules for configurable charge heads: a "percentage of another head" must name a different,
     * non-percentage head (no chains or loops) and use a percentage between 0 and 100.
     */
    void validate(BillItemConfig config) {
        if (config.getCalculationBasis() == BillItemConfig.CalculationBasis.PERCENT_OF_HEAD) {
            if (config.getBaseConfigId() == null || config.getBaseConfigId().isBlank()) {
                throw new IllegalArgumentException("Choose the charge head this one is a percentage of.");
            }
            if (config.getBaseConfigId().equals(config.getId())) {
                throw new IllegalArgumentException("A charge head cannot be a percentage of itself.");
            }
            BillItemConfig base = billItemConfigRepository.findById(config.getBaseConfigId())
                    .orElseThrow(() -> new IllegalArgumentException("The base charge head was not found."));
            if (base.getCalculationBasis() == BillItemConfig.CalculationBasis.PERCENT_OF_HEAD) {
                throw new IllegalArgumentException("The base charge head cannot itself be a percentage of another head.");
            }
            if (config.getRate().signum() < 0 || config.getRate().compareTo(new java.math.BigDecimal("100")) > 0) {
                throw new IllegalArgumentException("Enter a percentage between 0 and 100.");
            }
        } else {
            config.setBaseConfigId(null);
        }
        if (config.getRate() != null && config.getRate().signum() < 0) {
            throw new IllegalArgumentException("Rates cannot be negative.");
        }
    }

    @Transactional
    public Optional<BillItemConfig> updateConfig(UpdateBillItemConfigDto updateDto) {
        return billItemConfigRepository.findById(updateDto.getId()).map(existingConfig -> {
            // Use mapper to update fields from DTO
            billItemConfigMapper.updateEntityFromDto(updateDto, existingConfig);

            // Handle HousingComplex relationship update
            if (updateDto.getHousingComplexId() != null) {
                if (existingConfig.getHousingComplex() == null || !updateDto.getHousingComplexId().equals(existingConfig.getHousingComplex().getId())) {
                    HousingComplex complex = housingComplexRepository.findById(updateDto.getHousingComplexId())
                            .orElseThrow(() -> new EntityNotFoundException("HousingComplex not found with ID: " + updateDto.getHousingComplexId()));
                    existingConfig.setHousingComplex(complex);
                }
            } else {
                existingConfig.setHousingComplex(null); // Set to null if ID is removed
            }

            validate(existingConfig);
            return billItemConfigRepository.save(existingConfig);
        });
    }

    @Transactional
    public boolean deleteConfig(String id) {
        log.info("Attempting to delete Billing Config with ID: {}", id);
        if (billItemConfigRepository.existsById(id)) {
            // Check if this config is referenced by any BillDetailsLineItem
            if (billDetailsLineItemRepository.existsByBillItemConfigId(id)) {
                log.warn("Attempted to delete BillItemConfig ID: {} which is currently referenced by BillDetailsLineItems.", id);
                throw new IllegalStateException("Cannot delete configuration: It is currently used in existing bills.");
            }
            billItemConfigRepository.deleteById(id);
            log.info("Billing Config deleted successfully: {}", id);
            return true;
        }
        log.warn("Billing Config not found for deletion with ID: {}", id);
        return false;
    }

  /*  @Transactional(readOnly = true)
    public List<BillItemConfig> getApplicableBillItemsForUnit(String complexId, String buildingType, LocalDate billingDate) {
        log.debug("Fetching applicable bill items for unit: complexId={}, buildingType={}, billingDate={}", complexId, buildingType, billingDate);
        return billItemConfigRepository.findApplicableConfigsForUnit(billingDate, complexId, buildingType);
    }*/

    @Transactional(readOnly = true)
    public List<BillItemConfig> getBillItemConfigsForComplexMonthlyGeneration(String complexId, LocalDate billingDate) {
        log.debug("Fetching bill item configs for complex monthly generation: complexId={}, billingDate={}", complexId, billingDate);
        return billItemConfigRepository.findForComplexOrGlobalByDate(complexId, billingDate);
    }
}
