import { API } from "../helpers/baseURL";
import { listQuery, type DocumentEvent, type ListFilter, type PagedResult } from "./listApi";

export type PriceChangeStatus = "draft" | "scheduled" | "applied" | "cancelled" | "reversed";

export type PriceChangeRule = {
  direction: string;
  method: string;
  amount: number;
  rounding: string;
};

export type PriceChangeLineSave = { variantId: string; priceAfter: number | null };

export type PriceChangeSave = PriceChangeRule & {
  reason: string;
  note: string | null;
  lines: PriceChangeLineSave[];
};

export type PriceChangeItem = {
  variantId: string;
  productId: string;
  sku: string;
  name: string;
  categoryName: string | null;
  brandName: string | null;
  priceIncTax: number;
  costExTax: number;
  taxRate: number;
};

export type PriceChangeLine = {
  variantId: string;
  productId: string;
  sku: string;
  name: string;
  priceBefore: number;
  priceAfter: number;
  currentPrice: number;
  isOverride: boolean;
  restored: boolean;
  costExTax: number;
  taxRate: number;
  marginBefore: number | null;
  marginAfter: number | null;
  storePrices: number;
};

export type PriceChangeListItem = {
  id: string;
  number: string;
  status: PriceChangeStatus;
  statusLabel: string;
  reason: string;
  reasonLabel: string;
  rule: string;
  lineCount: number;
  effectiveAt: string | null;
  appliedAt: string | null;
  createdAt: string;
  createdByName: string | null;
};

export type PriceChange = PriceChangeRule & {
  id: string;
  number: string;
  status: PriceChangeStatus;
  statusLabel: string;
  reason: string;
  reasonLabel: string;
  note: string | null;
  rule: string;
  effectiveAt: string | null;
  appliedAt: string | null;
  appliedByName: string | null;
  cancelledAt: string | null;
  reversedAt: string | null;
  reversedByName: string | null;
  createdAt: string;
  createdByName: string | null;
  impact: number;
  lines: PriceChangeLine[];
  events: DocumentEvent[];
};

export type PriceChangeItemFilter = { searchKeywords: string; categoryId: string; brandId: string; supplierId: string };

export function listPriceChanges(filter: ListFilter & { status: string }) {
  const query = new URLSearchParams(listQuery(filter));
  if (filter.status) {
    query.set("status", filter.status);
  }
  return API.get<PagedResult<PriceChangeListItem>>(`/price-change?${query}`).then((response) => response.data);
}

export function searchPriceChangeItems(filter: PriceChangeItemFilter) {
  const query = new URLSearchParams();
  Object.entries(filter).forEach(([key, value]) => {
    if (value) {
      query.set(key, value);
    }
  });
  return API.get<PriceChangeItem[]>(`/price-change/items?${query}`).then((response) => response.data);
}

export function previewPriceChange(request: PriceChangeRule & { lines: PriceChangeLineSave[] }) {
  return API.post<PriceChangeLine[]>("/price-change/preview", request).then((response) => response.data);
}

export function getPriceChange(id: string) {
  return API.get<PriceChange>(`/price-change/${id}`).then((response) => response.data);
}

export function createPriceChange(request: PriceChangeSave) {
  return API.post<PriceChange>("/price-change", request).then((response) => response.data);
}

export function updatePriceChange(id: string, request: PriceChangeSave) {
  return API.put<PriceChange>(`/price-change/${id}`, request).then((response) => response.data);
}

export function deletePriceChange(id: string) {
  return API.delete(`/price-change/${id}`).then((response) => response.data);
}

export function applyPriceChange(id: string) {
  return API.post<PriceChange>(`/price-change/${id}/apply`).then((response) => response.data);
}

export function schedulePriceChange(id: string, effectiveAt: string) {
  return API.post<PriceChange>(`/price-change/${id}/schedule`, { effectiveAt }).then((response) => response.data);
}

export function cancelPriceChange(id: string) {
  return API.post<PriceChange>(`/price-change/${id}/cancel`).then((response) => response.data);
}

export function reversePriceChange(id: string) {
  return API.post<PriceChange>(`/price-change/${id}/reverse`).then((response) => response.data);
}
