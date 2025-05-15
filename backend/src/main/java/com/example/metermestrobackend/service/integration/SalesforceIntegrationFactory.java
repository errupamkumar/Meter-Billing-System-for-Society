package com.example.metermestrobackend.service.integration;

import com.example.metermestrobackend.dto.SalesforceConfigDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class SalesforceIntegrationFactory implements IntegrationFactory<SalesforceConfigDto, SalesforceIntegrationStrategy> {

    private final SalesforceIntegrationStrategy salesforceIntegrationStrategy;

    @Autowired
    public SalesforceIntegrationFactory(SalesforceIntegrationStrategy salesforceIntegrationStrategy) {
        this.salesforceIntegrationStrategy = salesforceIntegrationStrategy;
    }

    @Override
    public SalesforceIntegrationStrategy createIntegrationStrategy() {
        return salesforceIntegrationStrategy;
    }
}
