package com.jooyoung.finance.category.dto;

import com.jooyoung.finance.category.CategoryType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record UpdateCategoryRequest(
    @NotBlank(message = "Category name is required")
    @Size(max = 100, message = "Category name must be at most 100 characters")
    String name,

    CategoryType type,

    @NotBlank(message = "Icon is required")
    @Size(max = 50, message = "Icon key must be at most 50 characters")
    String icon,

    @NotBlank(message = "Color is required")
    @Pattern(regexp = "^\\s*#[0-9A-Fa-f]{6}\\s*$", message = "Color must be a valid 6-digit hex code (e.g. #6DB6FE)")
    String color,

    UUID parentId
) {
}
