package com.example.metermestrobackend.service.integration;

import java.util.List;

/**
 * Defines the contract for specific third-party integration strategies.
 * @param <C> The type of configuration DTO this strategy uses.
 */
public interface IntegrationStrategy<C extends IntegrationConfigDto> {
    /**
     * Authenticates with the third-party service.
     * @param config The configuration DTO containing credentials and other settings.
     * @return true if authentication is successful, false otherwise.
     * @throws RuntimeException if authentication fails critically.
     */
    boolean authenticate(C config);

    /**
     * Fetches data from the third-party service.
     * @param config The configuration DTO.
     * @return A list of objects representing the fetched data.
     * @throws RuntimeException if data fetching fails.
     */
    List<Object> fetchData(C config); // Return type might be more specific

    /**
     * Synchronizes (sends/updates) data to the third-party service.
     * @param data The list of data objects to synchronize.
     * @param config The configuration DTO.
     * @throws RuntimeException if data synchronization fails.
     */
    void syncData(List<Object> data, C config); // Parameter type might be more specific
}
