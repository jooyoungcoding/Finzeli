import {
  CATEGORY_COLOR_METADATA,
  CATEGORY_ICON_METADATA,
  type CategoryItem,
  DEFAULT_CATEGORY_COLOR,
} from '../type/category.type';

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function isCategoriesEmpty(
  categories: readonly CategoryItem[] | null | undefined,
): boolean {
  return !categories || categories.length === 0;
}

export function isValidHexColor(color: string | null | undefined): boolean {
  if (!color) return false;
  return HEX_COLOR_REGEX.test(color.trim());
}

export function resolveCategoryColor(
  color: string | null | undefined,
): string {
  if (!color) return DEFAULT_CATEGORY_COLOR;
  const trimmed = color.trim();
  return HEX_COLOR_REGEX.test(trimmed)
    ? trimmed.toUpperCase()
    : DEFAULT_CATEGORY_COLOR;
}

export function getCategoryIconLabel(iconKey: string): string {
  const found = CATEGORY_ICON_METADATA.find((item) => item.key === iconKey);
  if (found) return found.label;
  return iconKey
    .split('-')
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ''))
    .join(' ');
}

export function getCategoryColorLabel(hex: string): string {
  const normalized = hex.trim().toUpperCase();
  const found = CATEGORY_COLOR_METADATA.find((item) => item.hex === normalized);
  return found ? `${found.label} (${normalized})` : normalized;
}

export function validateCreateCategoryInput(
  input: {
    readonly name: string;
    readonly icon: string | null;
    readonly color: string | null;
  },
  existingCategories: readonly CategoryItem[] = [],
): string | null {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return 'Please enter a category name.';
  }
  if (!input.icon || !input.icon.trim()) {
    return 'Please select an icon.';
  }
  if (!input.color || !isValidHexColor(input.color)) {
    return 'Please select a color.';
  }

  const lowerName = trimmedName.toLowerCase();
  const duplicate = existingCategories.some(
    (item) => item.name.trim().toLowerCase() === lowerName,
  );
  if (duplicate) {
    return 'A category with this name already exists.';
  }

  return null;
}
