import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type DataType = "products" | "categories" | "brands" | "suppliers";
export type OwnerKind = "head_office" | "trading" | "franchise";
export type SyncState = "synced" | "pending" | "off";

export type DistributionTypeRule = {
  dataType: DataType;
  isEnabled: boolean;
  sendToHeadOffice: boolean;
  sendToTrading: boolean;
  sendToFranchise: boolean;
};

export type DistributionSettings = {
  isEnabled: boolean;
  mode: string;
  sendToNewLocations: boolean;
  updatedAt?: string | null;
  updatedByName?: string | null;
  types: DistributionTypeRule[];
};

export type DistributionSettingsSave = Omit<DistributionSettings, "updatedAt" | "updatedByName">;

export type DistributionCounts = Record<SyncState, number>;

export type DistributionLocationType = {
  dataType: DataType;
  allowed: boolean;
  receives: boolean;
  status: SyncState;
  counts: DistributionCounts;
};

export type DistributionLocation = {
  locationId: string;
  name: string;
  ownerKind: OwnerKind;
  companyName: string | null;
  isPaused: boolean;
  lastSentAt: string | null;
  status: SyncState;
  counts: DistributionCounts;
  types: DistributionLocationType[];
};

export type DistributionOverview = {
  isEnabled: boolean;
  mode: string;
  totals: DistributionCounts;
  locationsUpToDate: number;
  itemCounts: { dataType: DataType; count: number }[];
  locations: DistributionLocation[];
};

export type DistributionLocationSave = {
  isPaused: boolean;
  receivesProducts: boolean;
  receivesCategories: boolean;
  receivesBrands: boolean;
  receivesSuppliers: boolean;
};

export type DistributionTarget = {
  id: string;
  name: string;
  isGroup: boolean;
};

export type DistributionItem = {
  id: string;
  dataType: DataType;
  name: string;
  detail: string | null;
  version: number;
  mode: string;
  targets: DistributionTarget[];
  status: SyncState;
  counts: DistributionCounts;
};

export type DistributionCell = {
  locationId: string;
  locationName: string;
  ownerKind: OwnerKind;
  companyName: string | null;
  state: SyncState;
  note: string;
  sentVersion: number | null;
  sentAt: string | null;
};

export type DistributionItemDetail = DistributionItem & {
  locations: DistributionCell[];
};

export type DistributionAudienceSave = {
  dataType: DataType;
  ids: string[];
  mode: string;
  locationIds: string[];
  locationGroupIds: string[];
};

export type DistributionSend = {
  dataType?: DataType | null;
  itemIds?: string[];
  locationIds?: string[];
};

export type DistributionRun = {
  id: string;
  trigger: string;
  summary: string;
  locationCount: number;
  updateCount: number;
  locationId: string | null;
  locationName: string | null;
  startedAt: string;
  startedByName: string | null;
};

export function getDistributionSettings() {
  return API.get<DistributionSettings>("/distribution/settings").then((response) => response.data);
}

export function saveDistributionSettings(request: DistributionSettingsSave) {
  return API.put<DistributionSettings>("/distribution/settings", request).then((response) => response.data);
}

export function getDistributionOverview() {
  return API.get<DistributionOverview>("/distribution/overview").then((response) => response.data);
}

export function saveDistributionLocation(locationId: string, request: DistributionLocationSave) {
  return API.put<DistributionOverview>(`/distribution/locations/${locationId}`, request).then((response) => response.data);
}

export function listDistributionItems(filter: ListFilter & { dataType: DataType; state: string }) {
  const query = new URLSearchParams(listQuery(filter));
  query.set("dataType", filter.dataType);
  if (filter.state) {
    query.set("state", filter.state);
  }
  return API.get<PagedResult<DistributionItem>>(`/distribution/items?${query}`).then((response) => response.data);
}

export function getDistributionItem(dataType: DataType, id: string) {
  return API.get<DistributionItemDetail>(`/distribution/items/${dataType}/${id}`).then((response) => response.data);
}

export function saveDistributionAudience(request: DistributionAudienceSave) {
  return API.put<DistributionItem[]>("/distribution/items/audience", request).then((response) => response.data);
}

export function sendDistribution(request: DistributionSend) {
  return API.post<DistributionRun>("/distribution/send", request).then((response) => response.data);
}

export function listDistributionRuns(filter: ListFilter & { trigger: string }) {
  const query = new URLSearchParams(listQuery(filter));
  if (filter.trigger) {
    query.set("trigger", filter.trigger);
  }
  return API.get<PagedResult<DistributionRun>>(`/distribution/runs?${query}`).then((response) => response.data);
}
