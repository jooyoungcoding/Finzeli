import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCategory } from '../../../service/categories/CategoryService';
import { useAuthStore } from '../../../store/auth.store';
import { useCategoryStore } from '../../../store/category.store';
import type { Category, CreateCategoryRequest } from '../type/category.type';
import {
  CATEGORIES_ROOT_QUERY_KEY,
  getCategoriesQueryKey,
} from './useCategories';

export function useCreateCategory() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const upsertCategory = useCategoryStore((state) => state.upsertCategory);

  return useMutation<Category, Error, CreateCategoryRequest>({
    mutationFn: createCategory,
    onSuccess: async (createdCategory) => {
      upsertCategory(createdCategory);

      const targetUserId = createdCategory.userId ?? userId;
      queryClient.setQueryData<Category[]>(
        getCategoriesQueryKey(targetUserId),
        (prev) => {
          const existing = prev ?? [];
          return [
            ...existing.filter((item) => item.id !== createdCategory.id),
            createdCategory,
          ];
        },
      );

      await queryClient.invalidateQueries({
        queryKey: CATEGORIES_ROOT_QUERY_KEY,
      });
    },
  });
}
