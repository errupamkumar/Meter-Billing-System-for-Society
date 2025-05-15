package com.example.metermestrobackend.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
public class UnitDto {
    private String id;
    private String number;
    private String buildingId;
    private String buildingName; // Denormalized
    private String complexName; // Denormalized
    private BigDecimal areaSqFt;
    private List<ResidentInfoDto> residents; // List of associated residents

    @Data
    public static class ResidentInfoDto {
        private String userId;
        private String name;
        private String relationshipType;
    }
}
