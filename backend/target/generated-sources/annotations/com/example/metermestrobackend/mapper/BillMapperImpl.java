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
    date = "2025-05-13T15:25:43+0530",
    comments = "version: 1.5.5.Final, compiler: Eclipse JDT (IDE) 3.42.0.z20250331-1358, environment: Java 21.0.6 (Eclipse Adoptium)"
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
        billDto.setAmountDue( bill.getAmountDue() );
        billDto.setAmountDueInWords( bill.getAmountDueInWords() );
        billDto.setBalanceCarriedForward( bill.getBalanceCarriedForward() );
        billDto.setBillDate( bill.getBillDate() );
        billDto.setBillMonth( bill.getBillMonth() );
        billDto.setBillNumber( bill.getBillNumber() );
        billDto.setBillPeriodEnd( bill.getBillPeriodEnd() );
        billDto.setBillPeriodStart( bill.getBillPeriodStart() );
        billDto.setBillYear( bill.getBillYear() );
        billDto.setBillingRatePerKwh( bill.getBillingRatePerKwh() );
        billDto.setCgstAmount( bill.getCgstAmount() );
        billDto.setCgstRate( bill.getCgstRate() );
        billDto.setCredits( bill.getCredits() );
        billDto.setCurrentCharges( bill.getCurrentCharges() );
        billDto.setDelayedPaymentCharges( bill.getDelayedPaymentCharges() );
        billDto.setDetails( billDetailsLineItemMapper.toDto( bill.getDetails() ) );
        billDto.setDueDate( bill.getDueDate() );
        billDto.setGeneratedAt( bill.getGeneratedAt() );
        billDto.setId( bill.getId() );
        billDto.setIgstAmount( bill.getIgstAmount() );
        billDto.setIgstRate( bill.getIgstRate() );
        billDto.setNonTaxableAmountTotal( bill.getNonTaxableAmountTotal() );
        billDto.setPaymentDate( bill.getPaymentDate() );
        billDto.setPreviousDues( bill.getPreviousDues() );
        billDto.setSgstAmount( bill.getSgstAmount() );
        billDto.setSgstRate( bill.getSgstRate() );
        billDto.setStatus( bill.getStatus() );
        billDto.setTaxableAmountTotal( bill.getTaxableAmountTotal() );
        billDto.setTotalGstAmount( bill.getTotalGstAmount() );
        billDto.setUsageKwh( bill.getUsageKwh() );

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

        bill.setAmountDue( dto.getAmountDue() );
        bill.setAmountDueInWords( dto.getAmountDueInWords() );
        bill.setBalanceCarriedForward( dto.getBalanceCarriedForward() );
        bill.setBillDate( dto.getBillDate() );
        bill.setBillMonth( dto.getBillMonth() );
        bill.setBillNumber( dto.getBillNumber() );
        bill.setBillPeriodEnd( dto.getBillPeriodEnd() );
        bill.setBillPeriodStart( dto.getBillPeriodStart() );
        bill.setBillYear( dto.getBillYear() );
        bill.setBillingRatePerKwh( dto.getBillingRatePerKwh() );
        bill.setCgstAmount( dto.getCgstAmount() );
        bill.setCgstRate( dto.getCgstRate() );
        bill.setCredits( dto.getCredits() );
        bill.setCurrentCharges( dto.getCurrentCharges() );
        bill.setDelayedPaymentCharges( dto.getDelayedPaymentCharges() );
        bill.setDueDate( dto.getDueDate() );
        bill.setGeneratedAt( dto.getGeneratedAt() );
        bill.setId( dto.getId() );
        bill.setIgstAmount( dto.getIgstAmount() );
        bill.setIgstRate( dto.getIgstRate() );
        bill.setNonTaxableAmountTotal( dto.getNonTaxableAmountTotal() );
        bill.setPaymentDate( dto.getPaymentDate() );
        bill.setPreviousDues( dto.getPreviousDues() );
        bill.setSgstAmount( dto.getSgstAmount() );
        bill.setSgstRate( dto.getSgstRate() );
        bill.setStatus( dto.getStatus() );
        bill.setTaxableAmountTotal( dto.getTaxableAmountTotal() );
        bill.setTotalGstAmount( dto.getTotalGstAmount() );
        bill.setUsageKwh( dto.getUsageKwh() );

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
