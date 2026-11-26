import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type PriceBookFilter = ListFilter & {
  isActive?: string;
};

export type PriceBookListItem = {
  id: string;
  name: string;
  locationGroupId: string | null;
  locationId: string | null;
  scopeName: string;
  isActive: boolean;
  entryCount: number;
};

export type PriceBook = {
  id: string;
  name: string;
  locationGroupId: string | null;
  locationId: string | null;
  scopeName: string;
  isActive: boolean;
  description: string | null;
};

export type PriceBookSave = {
  name: string;
  locationGroupId: string | null;
  locationId: string | null;
  isActive: boolean;
  description: string | null;
};

export type PriceSource = "location" | "price_zone" | "head_office";

export type LocationPrice = {
  locationId: string;
  locationName: string;
  isSold: boolean;
  priceIncTax: number;
  source: PriceSource;
  sourceName: string;
};

export function listPriceBooks(filter: PriceBookFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.isActive) {
    params.set("isActive", filter.isActive);
  }
  return API.get<PagedResult<PriceBookListItem>>(`/price-book?${params}`).then((response) => response.data);
}

export function getPriceBook(id: string) {
  return API.get<PriceBook>(`/price-book/${id}`).then((response) => response.data);
}

export function createPriceBook(request: PriceBookSave) {
  return API.post<PriceBook>("/price-book", request).then((response) => response.data);
}

export function updatePriceBook(id: string, request: PriceBookSave) {
  return API.put<PriceBook>(`/price-book/${id}`, request).then((response) => response.data);
}

export function deletePriceBook(id: string) {
  return API.delete(`/price-book/${id}`).then((response) => response.data);
}

export type PriceMatrixFilter = ListFilter & {
  categoryId?: string;
};

export type PriceMatrixColumn = {
  key: string;
  kind: "price_zone" | "location";
  locationGroupId: string | null;
  locationId: string | null;
  name: string;
  priceBookId: string | null;
  priceBookIsActive: boolean;
  isThisBook: boolean;
};

export type PriceMatrixCell = {
  columnKey: string;
  typedPriceIncTax: number | null;
  priceIncTax: number;
  source: PriceSource;
  sourceName: string;
  isSold: boolean;
};

export type PriceMatrixRow = {
  variantId: string;
  productId: string;
  productName: string;
  sku: string;
  shortDescription: string;
  categoryName: string;
  headOfficePriceIncTax: number;
  costExTax: number;
  taxRate: number;
  cells: PriceMatrixCell[];
};

export type PriceMatrix = PagedResult<PriceMatrixRow> & {
  columns: PriceMatrixColumn[];
};

export type PriceMatrixChange = {
  locationGroupId: string | null;
  locationId: string | null;
  variantId: string;
  priceIncTax: number | null;
};

export type PriceMatrixSaveResult = {
  saved: number;
  removed: number;
  createdPriceBooks: string[];
};

export function getPriceMatrix(priceBookId: string, filter: PriceMatrixFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.categoryId) {
    params.set("categoryId", filter.categoryId);
  }
  return API.get<PriceMatrix>(`/price-book/${priceBookId}/matrix?${params}`).then((response) => response.data);
}

export function savePriceMatrix(priceBookId: string, request: { reason: string; changes: PriceMatrixChange[] }) {
  return API.put<PriceMatrixSaveResult>(`/price-book/${priceBookId}/matrix`, request).then((response) => response.data);
}

export function getSkuLocationPrices(variantId: string) {
  return API.get<LocationPrice[]>(`/price-book/sku/${variantId}/locations`).then((response) => response.data);
}
