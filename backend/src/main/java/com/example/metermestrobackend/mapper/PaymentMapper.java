package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.PaymentDto;
import com.example.metermestrobackend.model.Payment;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface PaymentMapper {

    @Mapping(target = "billId", source = "bill.id")
    @Mapping(target = "userId", source = "user.id")
    @Mapping(target = "userName", source = "user.name")
    @Mapping(target = "receivedByUserId", source = "receivedByUser.id")
    @Mapping(target = "receivedByUserName", source = "receivedByUser.name")
    PaymentDto toDto(Payment payment);

    List<PaymentDto> toDto(List<Payment> payments);

    // No DTO to Entity needed for creation via request DTO
}
