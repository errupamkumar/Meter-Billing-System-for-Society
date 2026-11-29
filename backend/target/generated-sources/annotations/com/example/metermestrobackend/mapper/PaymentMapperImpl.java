package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.PaymentDto;
import com.example.metermestrobackend.model.Bill;
import com.example.metermestrobackend.model.Payment;
import com.example.metermestrobackend.model.User;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-11-29T15:28:21+0530",
    comments = "version: 1.6.3, compiler: javac, environment: Java 21.0.8 (Oracle Corporation)"
)
@Component
public class PaymentMapperImpl implements PaymentMapper {

    @Override
    public PaymentDto toDto(Payment payment) {
        if ( payment == null ) {
            return null;
        }

        PaymentDto paymentDto = new PaymentDto();

        paymentDto.setBillId( paymentBillId( payment ) );
        paymentDto.setUserId( paymentUserId( payment ) );
        paymentDto.setUserName( paymentUserName( payment ) );
        paymentDto.setReceivedByUserId( paymentReceivedByUserId( payment ) );
        paymentDto.setReceivedByUserName( paymentReceivedByUserName( payment ) );
        paymentDto.setId( payment.getId() );
        paymentDto.setAmountPaid( payment.getAmountPaid() );
        paymentDto.setPaymentDate( payment.getPaymentDate() );
        paymentDto.setPaymentMode( payment.getPaymentMode() );
        paymentDto.setTransactionId( payment.getTransactionId() );
        paymentDto.setNotes( payment.getNotes() );
        paymentDto.setCreatedAt( payment.getCreatedAt() );

        return paymentDto;
    }

    @Override
    public List<PaymentDto> toDto(List<Payment> payments) {
        if ( payments == null ) {
            return null;
        }

        List<PaymentDto> list = new ArrayList<PaymentDto>( payments.size() );
        for ( Payment payment : payments ) {
            list.add( toDto( payment ) );
        }

        return list;
    }

    private String paymentBillId(Payment payment) {
        Bill bill = payment.getBill();
        if ( bill == null ) {
            return null;
        }
        return bill.getId();
    }

    private String paymentUserId(Payment payment) {
        User user = payment.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getId();
    }

    private String paymentUserName(Payment payment) {
        User user = payment.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getName();
    }

    private String paymentReceivedByUserId(Payment payment) {
        User receivedByUser = payment.getReceivedByUser();
        if ( receivedByUser == null ) {
            return null;
        }
        return receivedByUser.getId();
    }

    private String paymentReceivedByUserName(Payment payment) {
        User receivedByUser = payment.getReceivedByUser();
        if ( receivedByUser == null ) {
            return null;
        }
        return receivedByUser.getName();
    }
}
