import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type VariantBatchListFilter = ListFilter & {
  isRecalled?: string;
  isExpired?: string;
};

export type VariantBatchSave = {
  lotCode: string;
  dateType: string;
  expiryDate: string | null;
  receivedOn: string;
  supplierId: string | null;
  notes: string | null;
};

export type VariantBatch = VariantBatchSave & {
  id: string;
  isRecalled: boolean;
  variantId: string;
  daysToExpiry: number | null;
  blocksSale: boolean;
  supplierName: string | null;
  createdAt: string;
  updatedAt: string;
};

function batchPath(productId: string, variantId: string) {
  return `/product/${productId}/variant/${variantId}/batch`;
}

export function listVariantBatches(productId: string, variantId: string, filter: VariantBatchListFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.isRecalled) {
    params.set("isRecalled", filter.isRecalled);
  }
  if (filter.isExpired) {
    params.set("isExpired", filter.isExpired);
  }
  return API.get<PagedResult<VariantBatch>>(`${batchPath(productId, variantId)}?${params.toString()}`).then((response) => response.data);
}

export function getVariantBatch(productId: string, variantId: string, id: string) {
  return API.get<VariantBatch>(`${batchPath(productId, variantId)}/${id}`).then((response) => response.data);
}

export function createVariantBatch(productId: string, variantId: string, request: VariantBatchSave) {
  return API.post<VariantBatch>(batchPath(productId, variantId), request).then((response) => response.data);
}

export function updateVariantBatch(productId: string, variantId: string, id: string, request: VariantBatchSave) {
  return API.put<VariantBatch>(`${batchPath(productId, variantId)}/${id}`, request).then((response) => response.data);
}

export function deleteVariantBatch(productId: string, variantId: string, id: string) {
  return API.delete(`${batchPath(productId, variantId)}/${id}`).then((response) => response.data);
}
