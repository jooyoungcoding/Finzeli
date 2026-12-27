import { useMutation } from '@tanstack/react-query';
import { createCategory } from '../../../service/categories/CategoryService';
import { useCategoryStore } from '../../../store/category.store';
import type { Category, CreateCategoryRequest } from '../type/category.type';

export function useCreateCategory() {
  const upsertCategory = useCategoryStore((state) => state.upsertCategory);

  return useMutation<Category, Error, CreateCategoryRequest>({
    mutationFn: createCategory,
    onSuccess: (createdCategory) => {
      upsertCategory(createdCategory);
    },
  });
}
