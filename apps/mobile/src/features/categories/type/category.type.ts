export type CategoryType = "expense";

export const CATEGORY_ICON_OPTIONS = [
  "utensils",
  "bus",
  "car",
  "pill",
  "heart-pulse",
  "shopping-bag",
  "shopping-cart",
  "home",
  "key-round",
  "gift",
  "coins",
  "banknote",
  "ticket",
  "film",
  "zap",
  "graduation-cap",
  "laptop",
  "trending-up",
  "wallet",
  "layers",
] as const;

export type CategoryIconKey = (typeof CATEGORY_ICON_OPTIONS)[number];

export interface CategoryIconMeta {
  readonly key: CategoryIconKey;
  readonly label: string;
}

export const CATEGORY_ICON_METADATA: readonly CategoryIconMeta[] = [
  { key: "utensils", label: "Food" },
  { key: "bus", label: "Transit" },
  { key: "car", label: "Car" },
  { key: "pill", label: "Medicine" },
  { key: "heart-pulse", label: "Health" },
  { key: "shopping-bag", label: "Groceries" },
  { key: "shopping-cart", label: "Shopping" },
  { key: "home", label: "Housing" },
  { key: "key-round", label: "Rent" },
  { key: "gift", label: "Gifts" },
  { key: "coins", label: "Savings" },
  { key: "banknote", label: "Salary" },
  { key: "ticket", label: "Tickets" },
  { key: "film", label: "Movies" },
  { key: "zap", label: "Bills" },
  { key: "graduation-cap", label: "Education" },
  { key: "laptop", label: "Freelance" },
  { key: "trending-up", label: "Invest" },
  { key: "wallet", label: "Wallet" },
  { key: "layers", label: "Other" },
];

export const CATEGORY_COLOR_OPTIONS = [
  "#6DB6FE",
  "#3299FF",
  "#0068FF",
  "#00D09E",
  "#10B981",
  "#14B8A6",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#8B5CF6",
  "#64748B",
] as const;

export type CategoryColorHex = (typeof CATEGORY_COLOR_OPTIONS)[number];

export interface CategoryColorMeta {
  readonly hex: CategoryColorHex;
  readonly label: string;
}

export const CATEGORY_COLOR_METADATA: readonly CategoryColorMeta[] = [
  { hex: "#6DB6FE", label: "Sky Blue" },
  { hex: "#3299FF", label: "Azure Blue" },
  { hex: "#0068FF", label: "Royal Blue" },
  { hex: "#00D09E", label: "Mint Green" },
  { hex: "#10B981", label: "Emerald" },
  { hex: "#14B8A6", label: "Teal" },
  { hex: "#F59E0B", label: "Amber" },
  { hex: "#EF4444", label: "Coral Red" },
  { hex: "#EC4899", label: "Rose Pink" },
  { hex: "#8B5CF6", label: "Violet" },
  { hex: "#64748B", label: "Slate" },
];

export const DEFAULT_CATEGORY_ICON: CategoryIconKey = "layers";
export const DEFAULT_CATEGORY_COLOR = "#6DB6FE";

export interface CategoryItem {
  readonly id: string;
  readonly name: string;
  readonly type: CategoryType;
  readonly icon: CategoryIconKey | string;
  readonly color: string;
}

export interface CreateCategoryInput {
  readonly name: string;
  readonly icon: CategoryIconKey | string;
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
  userId: string;
  parentId: string | null;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  isArchived: boolean;
  createdAt: string; // Instant trả về dạng chuỗi ISO
  updatedAt: string;
}
