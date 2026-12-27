-- Drop global MCC-to-system-category table before removing system categories.
DROP TABLE IF EXISTS mcc_mappings;

-- Drop indexes and constraints on categories that depended on is_system.
DROP INDEX IF EXISTS categories_system_type_name_uidx;
DROP INDEX IF EXISTS categories_user_type_name_uidx;

ALTER TABLE categories
    DROP CONSTRAINT IF EXISTS categories_system_owner_chk;

-- Remove seeded system categories (rows without a user owner) so all categories are user-created.
DELETE FROM categories
WHERE user_id IS NULL;

ALTER TABLE categories
    ALTER COLUMN user_id SET NOT NULL,
    DROP COLUMN IF EXISTS is_system;

CREATE UNIQUE INDEX IF NOT EXISTS categories_user_type_name_uidx
    ON categories (user_id, type, lower(name))
    WHERE is_archived = false;

-- Recreate mcc_mappings scoped per user -> user's own category.
CREATE TABLE mcc_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mcc_code TEXT NOT NULL,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT mcc_mappings_code_chk CHECK (mcc_code ~ '^[0-9]{4}$'),
    CONSTRAINT mcc_mappings_user_code_unique UNIQUE (user_id, mcc_code)
);

CREATE INDEX mcc_mappings_category_id_idx ON mcc_mappings (category_id);
