package com.jooyoung.finance.category;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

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

}
