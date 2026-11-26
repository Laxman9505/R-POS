import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";
import type { IndustryData } from "./productApi";

export type VariantSerialListFilter = ListFilter & {
  status?: string;
  locationId?: string;
};

export type VariantSerialSave = {
  serialNumber: string;
  status: string;
  locationId: string | null;
  binCode: string | null;
  batchId: string | null;
  rfidEpc: string | null;
  costExTax: number | null;
  receivedAt: string | null;
  soldAt: string | null;
  industryData: IndustryData;
};

export type VariantSerial = VariantSerialSave & {
  id: string;
  variantId: string;
  locationName: string | null;
  lotCode: string | null;
  createdAt: string;
  updatedAt: string;
};

function serialPath(productId: string, variantId: string) {
  return `/product/${productId}/variant/${variantId}/serial`;
}

export function listVariantSerials(productId: string, variantId: string, filter: VariantSerialListFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.status) {
    params.set("status", filter.status);
  }
  if (filter.locationId) {
    params.set("locationId", filter.locationId);
  }
  return API.get<PagedResult<VariantSerial>>(`${serialPath(productId, variantId)}?${params.toString()}`).then((response) => response.data);
}

export function getVariantSerial(productId: string, variantId: string, id: string) {
  return API.get<VariantSerial>(`${serialPath(productId, variantId)}/${id}`).then((response) => response.data);
}

export function createVariantSerial(productId: string, variantId: string, request: VariantSerialSave) {
  return API.post<VariantSerial>(serialPath(productId, variantId), request).then((response) => response.data);
}

export function updateVariantSerial(productId: string, variantId: string, id: string, request: VariantSerialSave) {
  return API.put<VariantSerial>(`${serialPath(productId, variantId)}/${id}`, request).then((response) => response.data);
}

export function deleteVariantSerial(productId: string, variantId: string, id: string) {
  return API.delete(`${serialPath(productId, variantId)}/${id}`).then((response) => response.data);
}
