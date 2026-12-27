import { apiFetch } from "../../api/client";
import type {
  Category,
  CreateCategoryRequest,
} from "../../features/categories/type/category.type";

export function createCategory(
  payload: CreateCategoryRequest,
): Promise<Category> {
  return apiFetch<Category, CreateCategoryRequest>("/api/categories", {
    method: "POST",
    body: payload,
  });
}
