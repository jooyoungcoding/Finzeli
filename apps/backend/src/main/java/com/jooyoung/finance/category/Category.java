package com.jooyoung.finance.category;

import com.jooyoung.finance.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

// TODO: Define fields, ID, JPA mappings and Flyway migration.
@Entity
@Table(name = "categories")
public class Category {
    public static final CategoryType DEFAULT_TYPE = CategoryType.EXPENSE;
    public static final String DEFAULT_ICON = "layers";
    public static final String DEFAULT_COLOR = "#6DB6FE";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "user_id", nullable = true)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private Category parent;

    @Column(name = "name", nullable = false)
    private String name;

    @Convert(converter = CategoryTypeConverter.class)
    @Column(name = "type", nullable = false)
    private CategoryType type = DEFAULT_TYPE;

    @Column(name = "icon", nullable = false)
    private String icon = DEFAULT_ICON;

    @Column(name = "color", nullable = false)
    private String color = DEFAULT_COLOR;

    @Column(name = "is_system", nullable = false)
    private boolean system;

    @Column(name = "is_archived", nullable = false)
    private boolean archived;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Category() {
    }

    public Category(User user, Category parent, String name, CategoryType type, String icon, String color) {
        this.user = user;
        this.parent = parent;
        this.name = name;
        this.type = (type != null) ? type : DEFAULT_TYPE;
        this.icon = icon;
        this.color = color;
        this.system = false;
    }

    public UUID getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public Category getParent() {
        return parent;
    }

    public void setParent(Category parent) {
        this.parent = parent;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public CategoryType getType() {
        return type;
    }

    public void setType(CategoryType type) {
        this.type = (type != null) ? type : DEFAULT_TYPE;
    }

    public String getIcon() {
        return icon;
    }

    public void setIcon(String icon) {
        this.icon = icon;
    }

    public String getColor() {
        return color;
    }

    public void setColor(String color) {
        this.color = color;
    }

    public boolean isSystem() {
        return system;
    }

    public void setSystem(boolean system) {
        this.system = system;
    }

    public boolean isArchived() {
        return archived;
    }

    public void setArchived(boolean archived) {
        this.archived = archived;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

}
