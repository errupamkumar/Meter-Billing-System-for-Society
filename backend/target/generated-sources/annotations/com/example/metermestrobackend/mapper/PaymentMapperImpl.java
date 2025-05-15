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
    date = "2025-05-13T15:25:41+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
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
        paymentDto.setAmountPaid( payment.getAmountPaid() );
        paymentDto.setCreatedAt( payment.getCreatedAt() );
        paymentDto.setId( payment.getId() );
        paymentDto.setNotes( payment.getNotes() );
        paymentDto.setPaymentDate( payment.getPaymentDate() );
        paymentDto.setPaymentMode( payment.getPaymentMode() );
        paymentDto.setTransactionId( payment.getTransactionId() );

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
        if ( payment == null ) {
            return null;
        }
        Bill bill = payment.getBill();
        if ( bill == null ) {
            return null;
        }
        String id = bill.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String paymentUserId(Payment payment) {
        if ( payment == null ) {
            return null;
        }
        User user = payment.getUser();
        if ( user == null ) {
            return null;
        }
        String id = user.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String paymentUserName(Payment payment) {
        if ( payment == null ) {
            return null;
        }
        User user = payment.getUser();
        if ( user == null ) {
            return null;
        }
        String name = user.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String paymentReceivedByUserId(Payment payment) {
        if ( payment == null ) {
            return null;
        }
        User receivedByUser = payment.getReceivedByUser();
        if ( receivedByUser == null ) {
            return null;
        }
        String id = receivedByUser.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String paymentReceivedByUserName(Payment payment) {
        if ( payment == null ) {
            return null;
        }
        User receivedByUser = payment.getReceivedByUser();
        if ( receivedByUser == null ) {
            return null;
        }
        String name = receivedByUser.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
