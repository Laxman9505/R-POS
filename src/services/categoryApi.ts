import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type Category = {
  id: string;
  name: string;
  parentCategoryId?: string | null;
  parentName?: string | null;
  sortOrder: number;
};

export type CategorySave = {
  name: string;
  parentCategoryId?: string | null;
  sortOrder: number;
};

export function listCategories(filter: ListFilter) {
  return API.get<PagedResult<Category>>(`/category?${listQuery(filter)}`).then((response) => response.data);
}

export function getCategory(id: string) {
  return API.get<Category>(`/category/${id}`).then((response) => response.data);
}

export function createCategory(request: CategorySave) {
  return API.post<Category>("/category", request).then((response) => response.data);
}

export function updateCategory(id: string, request: CategorySave) {
  return API.put<Category>(`/category/${id}`, request).then((response) => response.data);
}

export function deleteCategory(id: string) {
  return API.delete(`/category/${id}`).then((response) => response.data);
}
