package com.example.metermestrobackend.dto;

import lombok.Data;

@Data
public class BuildingDto {
    private String id;
    private String name;
    private String type;
    private String housingComplexId;
    private String housingComplexName; // Denormalized complex name
    private Integer meterCapacityWatts; // Added new attribute

}
