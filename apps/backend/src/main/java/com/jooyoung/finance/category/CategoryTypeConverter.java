package com.jooyoung.finance.category;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class CategoryTypeConverter implements AttributeConverter<CategoryType, String> {

    @Override
    public String convertToDatabaseColumn(CategoryType attribute) {
        return attribute == null ? null : attribute.getValue();
    }

    @Override
    public CategoryType convertToEntityAttribute(String dbData) {
        return CategoryType.fromValue(dbData);
    }
}