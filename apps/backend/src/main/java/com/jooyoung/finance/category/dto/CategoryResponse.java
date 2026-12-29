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
        boolean isSystem,
        boolean isArchived,
        Instant createdAt,
        Instant updatedAt) {
    public static CategoryResponse from(Category category) {
        UUID userId = category.getUser() != null ? category.getUser().getId() : null;
        UUID parentId = category.getParent() != null ? category.getParent().getId() : null;
        return new CategoryResponse(
                category.getId(),
                userId,
                parentId,
                category.getName(),
                category.getType(),
                category.getIcon(),
                category.getColor(),
                category.isSystem(),
                category.isArchived(),
                category.getCreatedAt(),
                category.getUpdatedAt());
    }
}
