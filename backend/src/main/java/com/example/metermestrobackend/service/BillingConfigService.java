package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.CreateBillItemConfigDto;
import com.example.metermestrobackend.dto.UpdateBillItemConfigDto;
import com.example.metermestrobackend.mapper.BillItemConfigMapper;
import com.example.metermestrobackend.model.BillItemConfig;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.repository.BillItemConfigRepository;
import com.example.metermestrobackend.repository.HousingComplexRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class BillingConfigService {

    @Autowired
    private BillItemConfigRepository billItemConfigRepository;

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

        return billItemConfigRepository.save(config);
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

            return billItemConfigRepository.save(existingConfig);
        });
    }

    @Transactional
    public boolean deleteConfig(String id) {
        if (billItemConfigRepository.existsById(id)) {
            billItemConfigRepository.deleteById(id);
            return true;
        }
        return false;
    }
}
