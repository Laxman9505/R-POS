import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type RecallStatus = "draft" | "active" | "closed";

export type RecallListItem = {
  id: string;
  number: string;
  name: string;
  supplierName: string | null;
  reference: string | null;
  level: string;
  status: RecallStatus;
  keepBlock: boolean;
  blocksSale: boolean;
  lineCount: number;
  activatedAt: string | null;
  closedAt: string | null;
  createdAt: string;
};

export type RecallSummary = {
  active: number;
  closed: number;
  draft: number;
  total: number;
  activeValueExTax: number;
  activeUnits: number;
};

export type RecallTarget = { id: string; name: string; isGroup: boolean };

export type RecallLine = {
  id: string;
  variantId: string;
  productId: string;
  sku: string;
  productName: string;
  batchId: string | null;
  lotCode: string | null;
  expiryDate: string | null;
  averageCostExTax: number;
  onHand: number;
  secured: number;
  valueExTax: number;
};

export type RecallStock = {
  locationId: string;
  locationName: string;
  variantId: string;
  sku: string;
  productName: string;
  batchId: string | null;
  lotCode: string | null;
  areaId: string | null;
  areaName: string | null;
  sellable: number;
  damaged: number;
  quarantine: number;
  onHand: number;
};

export type RecallEvent = {
  id: string;
  type: string;
  label: string;
  detail: string | null;
  locationName: string | null;
  sku: string | null;
  lotCode: string | null;
  quantity: number | null;
  createdAt: string;
  createdByName: string | null;
};

export type RecallTotals = {
  affectedUnits: number;
  securedUnits: number;
  unsecuredUnits: number;
  recoveredUnits: number;
  valueExTax: number;
  locationCount: number;
};

export type Recall = RecallListItem & {
  supplierId: string | null;
  reason: string;
  scope: string;
  customerResolution: string;
  owner: string;
  supplierRecovery: string;
  notes: string | null;
  stockAccounted: boolean;
  customersResolved: boolean;
  supplierRecovered: boolean;
  authorityClosed: boolean;
  closeoutNote: string | null;
  createdByName: string | null;
  activatedByName: string | null;
  closedByName: string | null;
  canApprove: boolean;
  targets: RecallTarget[];
  lines: RecallLine[];
  stock: RecallStock[];
  events: RecallEvent[];
  totals: RecallTotals;
};

export type RecallSave = {
  name: string;
  supplierId: string | null;
  reference: string | null;
  reason: string;
  level: string;
  scope: string;
  locationIds: string[];
  locationGroupIds: string[];
  customerResolution: string;
  owner: string;
  supplierRecovery: string;
  notes: string | null;
  lines: { variantId: string; batchId: string | null }[];
};

export type RecallStockAction = {
  locationId: string;
  variantId: string;
  batchId: string | null;
  areaId: string | null;
  action: string;
  quantity: number;
  note: string | null;
};

export type RecallClose = {
  stockAccounted: boolean;
  customersResolved: boolean;
  supplierRecovered: boolean;
  authorityClosed: boolean;
  keepBlock: boolean;
  closeoutNote: string;
};

export function listRecalls(filter: ListFilter & { status: string }) {
  const query = new URLSearchParams(listQuery(filter));
  if (filter.status) {
    query.set("status", filter.status);
  }
  return API.get<PagedResult<RecallListItem>>(`/recall?${query}`).then((response) => response.data);
}

export function getRecallSummary() {
  return API.get<RecallSummary>("/recall/summary").then((response) => response.data);
}

export function getRecall(id: string) {
  return API.get<Recall>(`/recall/${id}`).then((response) => response.data);
}

export function createRecall(request: RecallSave) {
  return API.post<Recall>("/recall", request).then((response) => response.data);
}

export function updateRecall(id: string, request: RecallSave) {
  return API.put<Recall>(`/recall/${id}`, request).then((response) => response.data);
}

export function deleteRecall(id: string) {
  return API.delete(`/recall/${id}`).then((response) => response.data);
}

export function activateRecall(id: string) {
  return API.post<Recall>(`/recall/${id}/activate`).then((response) => response.data);
}

export function recallStockAction(id: string, request: RecallStockAction) {
  return API.post<Recall>(`/recall/${id}/stock-action`, request).then((response) => response.data);
}

export function closeRecall(id: string, request: RecallClose) {
  return API.post<Recall>(`/recall/${id}/close`, request).then((response) => response.data);
}

export function reopenRecall(id: string, note: string) {
  return API.post<Recall>(`/recall/${id}/reopen`, { note }).then((response) => response.data);
}
