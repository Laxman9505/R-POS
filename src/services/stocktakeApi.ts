import { API } from "../helpers/baseURL";
import { downloadFile } from "../helpers/download";
import { documentQuery, exportQuery, type DocumentEvent, type DocumentFilter, type PagedResult } from "./listApi";

export type StocktakeStatus = "scheduled" | "in_progress" | "completed" | "cancelled";
export type StocktakeKind = "quick" | "full" | "cycle" | "low_stock";

export type StocktakeSettings = {
  approvalThreshold: number;
  recountThreshold: number;
  blindCount: boolean;
  quickCountSize: number;
  updatedAt?: string | null;
  updatedByName?: string | null;
};

export type StocktakeItem = {
  variantId: string;
  productId: string;
  sku: string;
  productName: string;
  categoryName: string;
  sellingUnit: string;
  trackBatches: boolean;
  lowStock: boolean;
  priority: string;
  batchLines: number;
};

export type StocktakePrepared = {
  items: StocktakeItem[];
  lineCount: number;
  estimatedMinutes: number;
};

export type StocktakeListItem = {
  id: string;
  number: string;
  name: string;
  locationId: string;
  locationName: string;
  status: StocktakeStatus;
  statusLabel: string;
  kind: StocktakeKind;
  kindLabel: string;
  areaScope: string;
  areaId: string | null;
  areaLabel: string | null;
  scheduledFor: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  assignedToName: string | null;
  assignedToTeam: boolean;
  completedByName: string | null;
  startedByName: string | null;
  lineCount: number;
  countedLines: number;
  estimatedMinutes: number;
  varianceValueExTax: number;
};

export type StocktakeUnit = { name: string; baseQuantity: number };

export type StocktakeLine = {
  id: string;
  variantId: string;
  productId: string;
  sku: string;
  productName: string;
  categoryName: string;
  sellingUnit: string;
  batchId: string | null;
  lotCode: string | null;
  areaId: string | null;
  areaName: string | null;
  priority: string;
  expectedQuantity: number;
  movementsDuringCount: number;
  expectedAtCount: number;
  countedQuantity: number | null;
  countedAt: string | null;
  varianceQuantity: number | null;
  varianceValueExTax: number;
  material: boolean;
  unitCostExTax: number;
  reason: string | null;
  recountStatus: string;
  units: StocktakeUnit[];
};

export type Stocktake = StocktakeListItem & {
  categoryId: string | null;
  categoryName: string | null;
  brandId: string | null;
  brandName: string | null;
  frequency: string;
  frequencyLabel: string;
  assignedToUserId: string | null;
  transferPolicy: string;
  transferPolicyLabel: string;
  cancelledAt: string | null;
  createdByName: string | null;
  settings: StocktakeSettings;
  canApprove: boolean;
  approvalRequired: boolean;
  expectedHidden: boolean;
  needsRecount: number;
  notCounted: number;
  movedLines: number;
  lines: StocktakeLine[];
  events: DocumentEvent[];
};

export type StocktakeSummary = {
  lastCompletedAt: string | null;
  lastCompletedLines: number;
  lastVarianceValueExTax: number | null;
  lastNeedsRecount: number;
  nextScheduledFor: string | null;
  inProgress: number;
};

export type StocktakeSave = {
  name: string;
  locationIds: string[];
  kind: string;
  categoryId: string | null;
  brandId: string | null;
  areaScope: string;
  areaId: string | null;
  frequency: string;
  scheduledFor: string | null;
  assignedToUserId: string | null;
  assignedToTeam: boolean;
  transferPolicy: string;
  startNow: boolean;
  variantIds: string[] | null;
};

export type CountScope = { areaScope: string; areaId: string | null };

export type StocktakeCount = { lineId: string; countedQuantity: number | null; reason: string | null };

export function listStocktakes(filter: DocumentFilter) {
  return API.get<PagedResult<StocktakeListItem>>(`/stocktake?${documentQuery(filter)}`).then((response) => response.data);
}

export function getStocktakeSummary() {
  return API.get<StocktakeSummary>("/stocktake/summary").then((response) => response.data);
}

export function exportStocktakes(filter: DocumentFilter) {
  return downloadFile(`/stocktake/export?${exportQuery(filter)}`, "stocktake-variance.xlsx");
}

export function saveStocktakeSettings(request: StocktakeSettings) {
  return API.put<StocktakeSettings>("/stocktake/settings", request).then((response) => response.data);
}

export function prepareStocktake(locationId: string, kind: string, categoryId: string | null, brandId: string | null, scope: CountScope) {
  const query = new URLSearchParams({ locationId, kind, areaScope: scope.areaScope });
  if (scope.areaId) {
    query.set("areaId", scope.areaId);
  }
  if (categoryId) {
    query.set("categoryId", categoryId);
  }
  if (brandId) {
    query.set("brandId", brandId);
  }
  return API.get<StocktakePrepared>(`/stocktake/prepare?${query}`).then((response) => response.data);
}

export function getStocktake(id: string) {
  return API.get<Stocktake>(`/stocktake/${id}`).then((response) => response.data);
}

export function createStocktakes(request: StocktakeSave) {
  return API.post<Stocktake[]>("/stocktake", request).then((response) => response.data);
}

export function updateStocktake(id: string, request: StocktakeSave) {
  return API.put<Stocktake>(`/stocktake/${id}`, request).then((response) => response.data);
}

export function startStocktake(id: string) {
  return API.post<Stocktake>(`/stocktake/${id}/start`).then((response) => response.data);
}

export function saveStocktakeCounts(id: string, lines: StocktakeCount[]) {
  return API.put<Stocktake>(`/stocktake/${id}/counts`, { lines }).then((response) => response.data);
}

export function addStocktakeLine(id: string, variantId: string, batchId: string | null, areaId: string | null) {
  return API.post<Stocktake>(`/stocktake/${id}/lines`, { variantId, batchId, areaId }).then((response) => response.data);
}

export function finaliseStocktake(id: string) {
  return API.post<Stocktake>(`/stocktake/${id}/finalise`).then((response) => response.data);
}

export function cancelStocktake(id: string) {
  return API.post<Stocktake>(`/stocktake/${id}/cancel`).then((response) => response.data);
}
