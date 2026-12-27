-- Backfill any missing or invalid icon/color values before enforcing NOT NULL and CHECK constraints.
UPDATE categories
SET icon = 'layers'
WHERE icon IS NULL OR length(trim(icon)) = 0;

UPDATE categories
SET color = '#6DB6FE'
WHERE color IS NULL OR color !~ '^#[0-9A-Fa-f]{6}$';

ALTER TABLE categories
    ALTER COLUMN icon SET DEFAULT 'layers',
    ALTER COLUMN icon SET NOT NULL,
    ALTER COLUMN color SET DEFAULT '#6DB6FE',
    ALTER COLUMN color SET NOT NULL,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'categories_icon_nonempty_chk'
          AND conrelid = 'categories'::regclass
    ) THEN
        ALTER TABLE categories
            ADD CONSTRAINT categories_icon_nonempty_chk
            CHECK (length(trim(icon)) > 0);
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'categories_color_hex_chk'
          AND conrelid = 'categories'::regclass
    ) THEN
        ALTER TABLE categories
            ADD CONSTRAINT categories_color_hex_chk
            CHECK (color ~ '^#[0-9A-Fa-f]{6}$');
    END IF;
END $$;
