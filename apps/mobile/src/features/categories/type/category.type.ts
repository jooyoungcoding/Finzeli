import { FULL_COLOR_PALETTE } from "../utils/color.utils";

export type CategoryType = "expense" | "income";

export type CategoryIconKey = string;

export interface CategoryIconMeta {
  readonly key: CategoryIconKey;
  readonly label: string;
}

export type CategoryColorHex = string;

export interface CategoryColorMeta {
  readonly hex: CategoryColorHex;
  readonly label: string;
}

export const CATEGORY_COLOR_METADATA: readonly CategoryColorMeta[] =
  FULL_COLOR_PALETTE;

export const CATEGORY_COLOR_OPTIONS: readonly CategoryColorHex[] =
  FULL_COLOR_PALETTE.map((item) => item.hex);

export const DEFAULT_CATEGORY_ICON: CategoryIconKey = "layers";
export const DEFAULT_CATEGORY_COLOR = "#6DB6FE";

export interface CategoryItem {
  readonly id: string;
  readonly name: string;
  readonly type: CategoryType;
  readonly icon: CategoryIconKey;
  readonly color: string;
  readonly isSystem?: boolean;
}

export interface CreateCategoryInput {
  readonly name: string;
  readonly icon: CategoryIconKey;
  readonly color: string;
  readonly type?: CategoryType;
}

export const INITIAL_CATEGORIES: readonly CategoryItem[] = [];

export const CATEGORY_EMPTY_STATE_MESSAGE =
  "No categories yet. Tap + to add your first category.";

export interface CreateCategoryRequest {
  name: string;
  icon: string;
  color: string;
  type?: CategoryType; // không gửi thì Backend tự chọn 'expense'
  parentId?: string | null;
}

export interface Category {
  id: string;
  userId: string | null;
  parentId: string | null;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  isSystem: boolean;
  isArchived: boolean;
  createdAt: string; // Instant trả về dạng chuỗi ISO
  updatedAt: string;
}
