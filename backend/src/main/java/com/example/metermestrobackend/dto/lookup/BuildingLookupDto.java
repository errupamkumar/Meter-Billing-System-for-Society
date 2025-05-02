package com.example.metermestrobackend.dto.lookup;

import lombok.Data;

@Data
public class BuildingLookupDto {
    private String id;
    private String name;
    private String type;
    // Include complex ID/name if needed
    // private String complexId;
    // private String complexName;
}
