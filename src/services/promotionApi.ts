import { API } from "../helpers/baseURL";
import { listQuery, type DocumentEvent, type ListFilter, type PagedResult } from "./listApi";

export type PromotionStatus = "draft" | "active" | "paused" | "archived";
export type PromotionDisplayStatus = PromotionStatus | "scheduled" | "expired";
export type PromotionTargetRole = "qualify" | "reward" | "exclude";
export type PromotionTargetKind = "variant" | "product" | "category" | "brand";

export type PromotionListItem = {
  id: string;
  number: string;
  name: string;
  type: string;
  typeLabel: string;
  method: string;
  code: string | null;
  status: PromotionStatus;
  displayStatus: PromotionDisplayStatus;
  statusLabel: string;
  locationScope: string;
  startsAt: string;
  endsAt: string | null;
  updatedAt: string;
};

export type PromotionSummary = {
  active: number;
  scheduled: number;
  paused: number;
  draft: number;
};

export type PromotionTargetSave = {
  role: PromotionTargetRole;
  kind: PromotionTargetKind;
  targetId: string;
  quantity: number | null;
};

export type PromotionTier = {
  threshold: number;
  percent: number;
};

export type PromotionSave = {
  name: string;
  type: string;
  method: string;
  code: string | null;
  value: number;
  amountOncePerOrder: boolean;
  buyQuantity: number;
  getQuantity: number;
  rewardKind: string;
  rewardValue: number;
  setQuantity: number;
  requirement: string;
  minimumSpend: number | null;
  minimumQuantity: number | null;
  channelId: string | null;
  audience: string;
  locationScope: string;
  franchiseParticipation: string;
  funding: string;
  headOfficeSharePercent: number | null;
  startsAt: string;
  endsAt: string | null;
  weekdays: number;
  dailyStart: string | null;
  dailyEnd: string | null;
  maxUses: number | null;
  maxPerOrder: number | null;
  oncePerCustomer: boolean;
  budget: number | null;
  minimumMarginPercent: number | null;
  combinesWithProduct: boolean;
  combinesWithOrder: boolean;
  customerMessage: string | null;
  targets: PromotionTargetSave[];
  tiers: PromotionTier[];
  locationIds: string[];
  locationGroupIds: string[];
  customerGroupIds: string[];
  customerIds: string[];
};

export type PromotionTargetRow = PromotionTargetSave & { name: string; detail: string | null };
export type PromotionPlace = { id: string; name: string; isGroup: boolean };
export type PromotionNamed = { id: string; name: string };
export type PromotionOptIn = { locationId: string; locationName: string; joined: boolean; joinedAt: string | null; joinedByName: string | null };

export type Promotion = PromotionSave & {
  id: string;
  number: string;
  status: PromotionStatus;
  displayStatus: PromotionDisplayStatus;
  statusLabel: string;
  typeLabel: string;
  class: "product" | "order";
  summary: string;
  channelName: string | null;
  activatedAt: string | null;
  activatedByName: string | null;
  createdAt: string;
  createdByName: string | null;
  updatedAt: string;
  targetRows: PromotionTargetRow[];
  places: PromotionPlace[];
  customerGroupRows: PromotionNamed[];
  customerRows: PromotionNamed[];
  optIns: PromotionOptIn[];
  problems: string[];
  events: DocumentEvent[];
};

export type PromotionListFilter = ListFilter & { status: string; method: string; type: string; locationId: string };

export type PromotionTestLine = { variantId: string; quantity: number; unitPriceIncTax: number | null };

export type PromotionTestRequest = {
  locationId: string;
  channelId: string | null;
  customerId: string | null;
  at: string | null;
  promotionId: string | null;
  codes: string[];
  lines: PromotionTestLine[];
};

export type PromotionTestResult = {
  subtotal: number;
  saving: number;
  total: number;
  applied: string[];
  lines: {
    variantId: string;
    sku: string;
    name: string;
    quantity: number;
    unitPriceIncTax: number;
    lineTotal: number;
    discount: number;
    netTotal: number;
    promotions: string[];
  }[];
  offers: {
    promotionId: string;
    name: string;
    class: string;
    eligible: boolean;
    applied: boolean;
    saving: number;
    reasons: string[];
  }[];
};

export type PromotionStatusAction = "pause" | "resume" | "archive";

export function listPromotions(filter: PromotionListFilter) {
  const query = new URLSearchParams(listQuery(filter));
  (["status", "method", "type", "locationId"] as const).forEach((key) => {
    if (filter[key]) {
      query.set(key, filter[key]);
    }
  });
  return API.get<PagedResult<PromotionListItem>>(`/promotion?${query}`).then((response) => response.data);
}

export function getPromotionSummary() {
  return API.get<PromotionSummary>("/promotion/summary").then((response) => response.data);
}

export function getPromotion(id: string) {
  return API.get<Promotion>(`/promotion/${id}`).then((response) => response.data);
}

export function createPromotion(request: PromotionSave) {
  return API.post<Promotion>("/promotion", request).then((response) => response.data);
}

export function updatePromotion(id: string, request: PromotionSave) {
  return API.put<Promotion>(`/promotion/${id}`, request).then((response) => response.data);
}

export function deletePromotion(id: string) {
  return API.delete(`/promotion/${id}`).then((response) => response.data);
}

export function duplicatePromotion(id: string) {
  return API.post<Promotion>(`/promotion/${id}/duplicate`).then((response) => response.data);
}

export function activatePromotion(id: string) {
  return API.post<Promotion>(`/promotion/${id}/activate`).then((response) => response.data);
}

export function changePromotionStatus(ids: string[], action: PromotionStatusAction) {
  return API.post<{ count: number }>("/promotion/status", { ids, action }).then((response) => response.data);
}

export function setPromotionOptIn(id: string, locationId: string, joined: boolean) {
  return API.post<Promotion>(`/promotion/${id}/opt-in`, { locationId, joined }).then((response) => response.data);
}

export function testPromotions(request: PromotionTestRequest) {
  return API.post<PromotionTestResult>("/promotion/test", request).then((response) => response.data);
}
