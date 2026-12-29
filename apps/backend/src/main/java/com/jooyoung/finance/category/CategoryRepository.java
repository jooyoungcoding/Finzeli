package com.jooyoung.finance.category;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CategoryRepository extends JpaRepository<Category, UUID> {

        List<Category> findByUser_IdAndArchivedFalseOrderByCreatedAtAsc(UUID userId);

        Optional<Category> findByIdAndUser_IdAndArchivedFalse(UUID id, UUID userId);

        boolean existsByUser_IdAndNameIgnoreCaseAndArchivedFalse(
                        UUID userId,
                        String name);

        boolean existsByUser_IdAndNameIgnoreCaseAndArchivedFalseAndIdNot(
                        UUID userId,
                        String name,
                        UUID excludedId);

        @Query(value = """
                        SELECT c.*
                        FROM categories c
                        LEFT JOIN users u ON c.user_id = u.id
                        WHERE c.is_archived = false
                        AND (c.is_system = true OR u.id = :userId)
                        ORDER BY c.is_system DESC, c.created_at ASC, c.name ASC
                        """, nativeQuery = true)
        List<Category> findAllActiveForUser(@Param("userId") UUID userId);

}
