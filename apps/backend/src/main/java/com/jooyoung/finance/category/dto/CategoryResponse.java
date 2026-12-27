package com.jooyoung.finance.category.dto;

import com.jooyoung.finance.category.Category;
import com.jooyoung.finance.category.CategoryType;
import java.time.Instant;
import java.util.UUID;

public record CategoryResponse(
        UUID id,
        UUID userId,
        UUID parentId,
        String name,
        CategoryType type,
        String icon,
        String color,
        boolean isArchived,
        Instant createdAt,
        Instant updatedAt) {
    public static CategoryResponse from(Category category) {
        UUID parentId = category.getParent() != null ? category.getParent().getId() : null;
        return new CategoryResponse(
                category.getId(),
                category.getUser().getId(),
                parentId,
                category.getName(),
                category.getType(),
                category.getIcon(),
                category.getColor(),
                category.isArchived(),
                category.getCreatedAt(),
                category.getUpdatedAt());
    }
}
