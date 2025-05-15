
package com.example.metermestrobackend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class CreateApiKeyRequestDto {
    @NotBlank(message = "API key name is required.")
    @Size(min = 3, max = 100, message = "Name must be between 3 and 100 characters.")
    private String name;

    @NotEmpty(message = "At least one scope must be defined.")
    private List<String> scopes;

    // userId will be taken from authenticated principal or can be optional if creating system keys
}
