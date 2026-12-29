package com.jooyoung.finance.category;

import com.jooyoung.finance.category.dto.CategoryResponse;
import com.jooyoung.finance.category.dto.CreateCategoryRequest;
import com.jooyoung.finance.category.dto.UpdateCategoryRequest;
import com.jooyoung.finance.user.User;
import com.jooyoung.finance.user.UserRepository;

import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    public CategoryService(
            CategoryRepository categoryRepository,
            UserRepository userRepository) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CategoryResponse createCategory(UUID userId, CreateCategoryRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found!"));

        String normalizedName = request.name().trim();
        CategoryType resolvedType = request.type() != null ? request.type() : CategoryType.EXPENSE;
        String normalizedIcon = request.icon().trim();
        String normalizedColor = request.color().trim().toUpperCase(Locale.ROOT);

        if (categoryRepository.existsByUser_IdAndNameIgnoreCaseAndArchivedFalse(userId, normalizedName)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A category with this name already exists");
        }

        Category category = new Category(
                user,
                null,
                normalizedName,
                resolvedType,
                normalizedIcon,
                normalizedColor);
        category.setSystem(false);

        try {
            Category savedCategory = categoryRepository.saveAndFlush(category);
            return CategoryResponse.from(savedCategory);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A category with this name already exists",
                    ex);
        }
    };

    @Transactional(readOnly = true)
    public List<CategoryResponse> getCategories(UUID userId) {
        return categoryRepository.findAllActiveForUser(userId).stream().map(CategoryResponse::from).toList();
    }
}
