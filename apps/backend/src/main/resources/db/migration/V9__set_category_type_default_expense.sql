-- Set default category type to 'expense' so type is optional when creating categories.
ALTER TABLE categories
    ALTER COLUMN type SET DEFAULT 'expense';
