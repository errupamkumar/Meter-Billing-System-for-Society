package com.example.metermestrobackend.service.integration;

/**
 * Defines the contract for factories that create integration strategies.
 * @param <C> The type of configuration DTO.
 * @param <S> The type of integration strategy.
 */
public interface IntegrationFactory<C extends IntegrationConfigDto, S extends IntegrationStrategy<C>> {
    S createIntegrationStrategy();
}
