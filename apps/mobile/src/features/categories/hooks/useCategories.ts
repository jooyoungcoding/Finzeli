import { useQuery } from "@tanstack/react-query";
import { listCategories } from "../../../service/categories/CategoryService";
import { useAuthStore } from "../../../store/auth.store";
import type { Category } from "../type/category.type";

export const CATEGORIES_ROOT_QUERY_KEY = ["categories"] as const;

export function getCategoriesQueryKey(userId?: string | null) {
  return ["categories", userId ?? "anonymous"] as const;
}

export function useCategories() {
  const userId = useAuthStore((state) => state.user?.id);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery<Category[], Error>({
    queryKey: getCategoriesQueryKey(userId),
    queryFn: listCategories,
    enabled: isAuthenticated && Boolean(userId),
  });
}
