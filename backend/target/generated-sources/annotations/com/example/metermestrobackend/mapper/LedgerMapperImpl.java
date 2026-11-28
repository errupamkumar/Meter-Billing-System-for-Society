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
    date = "2026-11-28T22:44:14+0530",
    comments = "version: 1.6.3, compiler: javac, environment: Java 21.0.8 (Oracle Corporation)"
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
        User user = ledgerEntry.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getId();
    }

    private String ledgerEntryUserName(LedgerEntry ledgerEntry) {
        User user = ledgerEntry.getUser();
        if ( user == null ) {
            return null;
        }
        return user.getName();
    }

    private String ledgerEntryUnitId(LedgerEntry ledgerEntry) {
        Unit unit = ledgerEntry.getUnit();
        if ( unit == null ) {
            return null;
        }
        return unit.getId();
    }

    private String ledgerEntryUnitNumber(LedgerEntry ledgerEntry) {
        Unit unit = ledgerEntry.getUnit();
        if ( unit == null ) {
            return null;
        }
        return unit.getNumber();
    }

    private String ledgerEntryRelatedBillId(LedgerEntry ledgerEntry) {
        Bill relatedBill = ledgerEntry.getRelatedBill();
        if ( relatedBill == null ) {
            return null;
        }
        return relatedBill.getId();
    }

    private String ledgerEntryRelatedPaymentId(LedgerEntry ledgerEntry) {
        Payment relatedPayment = ledgerEntry.getRelatedPayment();
        if ( relatedPayment == null ) {
            return null;
        }
        return relatedPayment.getId();
    }
}
