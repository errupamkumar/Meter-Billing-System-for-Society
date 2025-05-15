package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.LedgerEntryDto;
import com.example.metermestrobackend.model.LedgerEntry;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface LedgerMapper {

    @Mapping(target = "userId", source = "user.id")
    @Mapping(target = "userName", source = "user.name")
    @Mapping(target = "unitId", source = "unit.id")
    @Mapping(target = "unitNumber", source = "unit.number")
    @Mapping(target = "relatedBillId", source = "relatedBill.id")
    @Mapping(target = "relatedPaymentId", source = "relatedPayment.id")
    LedgerEntryDto toDto(LedgerEntry ledgerEntry);

    List<LedgerEntryDto> toDto(List<LedgerEntry> ledgerEntries);

    // Add mapping from DTO to Entity if needed, though usually not for ledger display
}
