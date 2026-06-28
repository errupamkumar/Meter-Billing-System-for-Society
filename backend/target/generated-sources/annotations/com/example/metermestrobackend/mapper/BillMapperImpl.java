package com.example.metermestrobackend.mapper;

import com.example.metermestrobackend.dto.BillDto;
import com.example.metermestrobackend.mapper.lookup.BuildingLookupMapper;
import com.example.metermestrobackend.mapper.lookup.ComplexLookupMapper;
import com.example.metermestrobackend.mapper.lookup.RealEstateCompanyLookupMapper;
import com.example.metermestrobackend.mapper.lookup.UnitLookupMapper;
import com.example.metermestrobackend.model.Bill;
import com.example.metermestrobackend.model.Building;
import com.example.metermestrobackend.model.HousingComplex;
import com.example.metermestrobackend.model.RealEstateCompany;
import com.example.metermestrobackend.model.Unit;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-06-28T16:24:57+0530",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 21.0.9 (Azul Systems, Inc.)"
)
@Component
public class BillMapperImpl implements BillMapper {

    @Autowired
    private BillDetailsLineItemMapper billDetailsLineItemMapper;
    @Autowired
    private MeterReadingMapper meterReadingMapper;
    @Autowired
    private UnitLookupMapper unitLookupMapper;
    @Autowired
    private BuildingLookupMapper buildingLookupMapper;
    @Autowired
    private ComplexLookupMapper complexLookupMapper;
    @Autowired
    private RealEstateCompanyLookupMapper realEstateCompanyLookupMapper;

    @Override
    public BillDto toDto(Bill bill) {
        if ( bill == null ) {
            return null;
        }

        BillDto billDto = new BillDto();

        billDto.setUnitId( billUnitId( bill ) );
        billDto.setUnitDetails( unitLookupMapper.unitToDto( bill.getUnit() ) );
        billDto.setBuildingDetails( buildingLookupMapper.toDto( billUnitBuilding( bill ) ) );
        billDto.setComplexDetails( complexLookupMapper.toDto( billUnitBuildingHousingComplex( bill ) ) );
        billDto.setCompanyDetails( realEstateCompanyLookupMapper.toDto( billUnitBuildingHousingComplexRealEstateCompany( bill ) ) );
        billDto.setStartReading( meterReadingMapper.toDto( bill.getStartReading() ) );
        billDto.setEndReading( meterReadingMapper.toDto( bill.getEndReading() ) );
        billDto.setId( bill.getId() );
        billDto.setBillNumber( bill.getBillNumber() );
        billDto.setBillDate( bill.getBillDate() );
        billDto.setBillMonth( bill.getBillMonth() );
        billDto.setBillYear( bill.getBillYear() );
        billDto.setDueDate( bill.getDueDate() );
        billDto.setBillPeriodStart( bill.getBillPeriodStart() );
        billDto.setBillPeriodEnd( bill.getBillPeriodEnd() );
        billDto.setPreviousDues( bill.getPreviousDues() );
        billDto.setCredits( bill.getCredits() );
        billDto.setBalanceCarriedForward( bill.getBalanceCarriedForward() );
        billDto.setDelayedPaymentCharges( bill.getDelayedPaymentCharges() );
        billDto.setCurrentCharges( bill.getCurrentCharges() );
        billDto.setAmountDue( bill.getAmountDue() );
        billDto.setAmountDueInWords( bill.getAmountDueInWords() );
        billDto.setDetails( billDetailsLineItemMapper.toDto( bill.getDetails() ) );
        billDto.setTaxableAmountTotal( bill.getTaxableAmountTotal() );
        billDto.setNonTaxableAmountTotal( bill.getNonTaxableAmountTotal() );
        billDto.setCgstRate( bill.getCgstRate() );
        billDto.setSgstRate( bill.getSgstRate() );
        billDto.setIgstRate( bill.getIgstRate() );
        billDto.setCgstAmount( bill.getCgstAmount() );
        billDto.setSgstAmount( bill.getSgstAmount() );
        billDto.setIgstAmount( bill.getIgstAmount() );
        billDto.setTotalGstAmount( bill.getTotalGstAmount() );
        billDto.setStatus( bill.getStatus() );
        billDto.setPaymentDate( bill.getPaymentDate() );
        billDto.setUsageKwh( bill.getUsageKwh() );
        billDto.setBillingRatePerKwh( bill.getBillingRatePerKwh() );
        billDto.setGeneratedAt( bill.getGeneratedAt() );

        addResidentNameToUnitDto( bill, billDto );

        return billDto;
    }

    @Override
    public List<BillDto> toDto(List<Bill> bills) {
        if ( bills == null ) {
            return null;
        }

        List<BillDto> list = new ArrayList<BillDto>( bills.size() );
        for ( Bill bill : bills ) {
            list.add( toDto( bill ) );
        }

        return list;
    }

    @Override
    public Bill toEntity(BillDto dto) {
        if ( dto == null ) {
            return null;
        }

        Bill bill = new Bill();

        bill.setId( dto.getId() );
        bill.setBillNumber( dto.getBillNumber() );
        bill.setBillDate( dto.getBillDate() );
        bill.setBillMonth( dto.getBillMonth() );
        bill.setBillYear( dto.getBillYear() );
        bill.setDueDate( dto.getDueDate() );
        bill.setBillPeriodStart( dto.getBillPeriodStart() );
        bill.setBillPeriodEnd( dto.getBillPeriodEnd() );
        bill.setPreviousDues( dto.getPreviousDues() );
        bill.setCredits( dto.getCredits() );
        bill.setBalanceCarriedForward( dto.getBalanceCarriedForward() );
        bill.setDelayedPaymentCharges( dto.getDelayedPaymentCharges() );
        bill.setCurrentCharges( dto.getCurrentCharges() );
        bill.setAmountDue( dto.getAmountDue() );
        bill.setAmountDueInWords( dto.getAmountDueInWords() );
        bill.setTaxableAmountTotal( dto.getTaxableAmountTotal() );
        bill.setNonTaxableAmountTotal( dto.getNonTaxableAmountTotal() );
        bill.setCgstRate( dto.getCgstRate() );
        bill.setSgstRate( dto.getSgstRate() );
        bill.setIgstRate( dto.getIgstRate() );
        bill.setCgstAmount( dto.getCgstAmount() );
        bill.setSgstAmount( dto.getSgstAmount() );
        bill.setIgstAmount( dto.getIgstAmount() );
        bill.setTotalGstAmount( dto.getTotalGstAmount() );
        bill.setStatus( dto.getStatus() );
        bill.setPaymentDate( dto.getPaymentDate() );
        bill.setUsageKwh( dto.getUsageKwh() );
        bill.setBillingRatePerKwh( dto.getBillingRatePerKwh() );
        bill.setGeneratedAt( dto.getGeneratedAt() );

        return bill;
    }

    private String billUnitId(Bill bill) {
        if ( bill == null ) {
            return null;
        }
        Unit unit = bill.getUnit();
        if ( unit == null ) {
            return null;
        }
        String id = unit.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private Building billUnitBuilding(Bill bill) {
        if ( bill == null ) {
            return null;
        }
        Unit unit = bill.getUnit();
        if ( unit == null ) {
            return null;
        }
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        return building;
    }

    private HousingComplex billUnitBuildingHousingComplex(Bill bill) {
        if ( bill == null ) {
            return null;
        }
        Unit unit = bill.getUnit();
        if ( unit == null ) {
            return null;
        }
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        HousingComplex housingComplex = building.getHousingComplex();
        if ( housingComplex == null ) {
            return null;
        }
        return housingComplex;
    }

    private RealEstateCompany billUnitBuildingHousingComplexRealEstateCompany(Bill bill) {
        if ( bill == null ) {
            return null;
        }
        Unit unit = bill.getUnit();
        if ( unit == null ) {
            return null;
        }
        Building building = unit.getBuilding();
        if ( building == null ) {
            return null;
        }
        HousingComplex housingComplex = building.getHousingComplex();
        if ( housingComplex == null ) {
            return null;
        }
        RealEstateCompany realEstateCompany = housingComplex.getRealEstateCompany();
        if ( realEstateCompany == null ) {
            return null;
        }
        return realEstateCompany;
    }
}
