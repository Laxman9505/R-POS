import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type Brand = {
  id: string;
  name: string;
  description?: string | null;
};

export type BrandSave = {
  name: string;
  description?: string | null;
};

export function listBrands(filter: ListFilter) {
  return API.get<PagedResult<Brand>>(`/brand?${listQuery(filter)}`).then((response) => response.data);
}

export function getBrand(id: string) {
  return API.get<Brand>(`/brand/${id}`).then((response) => response.data);
}

export function createBrand(request: BrandSave) {
  return API.post<Brand>("/brand", request).then((response) => response.data);
}

export function updateBrand(id: string, request: BrandSave) {
  return API.put<Brand>(`/brand/${id}`, request).then((response) => response.data);
}

export function deleteBrand(id: string) {
  return API.delete(`/brand/${id}`).then((response) => response.data);
}
