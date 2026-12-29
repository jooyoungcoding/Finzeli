import { create } from 'zustand';
import {
  type Category,
  type CategoryItem,
  INITIAL_CATEGORIES,
} from '../features/categories/type/category.type.ts';
import { resolveCategoryColor } from '../features/categories/utils/category.utils.ts';

interface CategoryState {
  categories: readonly CategoryItem[];
  upsertCategory: (category: Category) => CategoryItem;
  resetCategories: () => void;
}

export function toCategoryItem(category: Category): CategoryItem {
  return {
    id: category.id,
    name: category.name,
    type: category.type,
    icon: category.icon,
    color: resolveCategoryColor(category.color),
    isSystem: category.isSystem,
  };
}

export const useCategoryStore = create<CategoryState>((set) => ({
  categories: INITIAL_CATEGORIES,
  upsertCategory: (category) => {
    const item = toCategoryItem(category);
    set((state) => ({
      categories: [
        ...state.categories.filter((existing) => existing.id !== item.id),
        item,
      ],
    }));
    return item;
  },
  resetCategories: () => {
    set({ categories: INITIAL_CATEGORIES });
  },
}));
