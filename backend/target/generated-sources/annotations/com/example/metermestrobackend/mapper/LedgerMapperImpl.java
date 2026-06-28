package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.LedgerEntryDto;
import com.example.metermestrobackend.model.Bill;
import com.example.metermestrobackend.model.LedgerEntry;
import com.example.metermestrobackend.model.Payment;
import com.example.metermestrobackend.model.Unit;
import com.example.metermestrobackend.model.User;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-06-28T16:24:57+0530",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Azul Systems, Inc.)"
)
@Component
public class LedgerMapperImpl implements LedgerMapper {

    @Override
    public LedgerEntryDto toDto(LedgerEntry ledgerEntry) {
        if ( ledgerEntry == null ) {
            return null;
        }

        LedgerEntryDto ledgerEntryDto = new LedgerEntryDto();

        ledgerEntryDto.setUserId( ledgerEntryUserId( ledgerEntry ) );
        ledgerEntryDto.setUserName( ledgerEntryUserName( ledgerEntry ) );
        ledgerEntryDto.setUnitId( ledgerEntryUnitId( ledgerEntry ) );
        ledgerEntryDto.setUnitNumber( ledgerEntryUnitNumber( ledgerEntry ) );
        ledgerEntryDto.setRelatedBillId( ledgerEntryRelatedBillId( ledgerEntry ) );
        ledgerEntryDto.setRelatedPaymentId( ledgerEntryRelatedPaymentId( ledgerEntry ) );
        ledgerEntryDto.setId( ledgerEntry.getId() );
        ledgerEntryDto.setEntryDate( ledgerEntry.getEntryDate() );
        ledgerEntryDto.setDocumentNumber( ledgerEntry.getDocumentNumber() );
        ledgerEntryDto.setNarration( ledgerEntry.getNarration() );
        ledgerEntryDto.setEntryType( ledgerEntry.getEntryType() );
        ledgerEntryDto.setDebitAmount( ledgerEntry.getDebitAmount() );
        ledgerEntryDto.setCreditAmount( ledgerEntry.getCreditAmount() );
        ledgerEntryDto.setBalanceAfterTransaction( ledgerEntry.getBalanceAfterTransaction() );

        return ledgerEntryDto;
    }

    @Override
    public List<LedgerEntryDto> toDto(List<LedgerEntry> ledgerEntries) {
        if ( ledgerEntries == null ) {
            return null;
        }

        List<LedgerEntryDto> list = new ArrayList<LedgerEntryDto>( ledgerEntries.size() );
        for ( LedgerEntry ledgerEntry : ledgerEntries ) {
            list.add( toDto( ledgerEntry ) );
        }

        return list;
    }

    private String ledgerEntryUserId(LedgerEntry ledgerEntry) {
        if ( ledgerEntry == null ) {
            return null;
        }
        User user = ledgerEntry.getUser();
        if ( user == null ) {
            return null;
        }
        String id = user.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String ledgerEntryUserName(LedgerEntry ledgerEntry) {
        if ( ledgerEntry == null ) {
            return null;
        }
        User user = ledgerEntry.getUser();
        if ( user == null ) {
            return null;
        }
        String name = user.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String ledgerEntryUnitId(LedgerEntry ledgerEntry) {
        if ( ledgerEntry == null ) {
            return null;
        }
        Unit unit = ledgerEntry.getUnit();
        if ( unit == null ) {
            return null;
        }
        String id = unit.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String ledgerEntryUnitNumber(LedgerEntry ledgerEntry) {
        if ( ledgerEntry == null ) {
            return null;
        }
        Unit unit = ledgerEntry.getUnit();
        if ( unit == null ) {
            return null;
        }
        String number = unit.getNumber();
        if ( number == null ) {
            return null;
        }
        return number;
    }

    private String ledgerEntryRelatedBillId(LedgerEntry ledgerEntry) {
        if ( ledgerEntry == null ) {
            return null;
        }
        Bill relatedBill = ledgerEntry.getRelatedBill();
        if ( relatedBill == null ) {
            return null;
        }
        String id = relatedBill.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String ledgerEntryRelatedPaymentId(LedgerEntry ledgerEntry) {
        if ( ledgerEntry == null ) {
            return null;
        }
        Payment relatedPayment = ledgerEntry.getRelatedPayment();
        if ( relatedPayment == null ) {
            return null;
        }
        String id = relatedPayment.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }
}
