import { API } from "../helpers/baseURL";
import { downloadFile } from "../helpers/download";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type StoreCreditStatus = "active" | "used" | "expired" | "cancelled";

export type StoreCreditListItem = {
  id: string;
  number: string;
  customerId: string;
  customerName: string;
  customerContact: string | null;
  status: StoreCreditStatus;
  statusLabel: string;
  reason: string;
  reasonLabel: string;
  reference: string | null;
  issuedAmount: number;
  used: number;
  balance: number;
  recoveryDue: number;
  expiresOn: string | null;
  createdAt: string;
};

export type StoreCreditActivity = {
  id: string;
  type: string;
  typeLabel: string;
  amount: number;
  balanceAfter: number;
  reason: string | null;
  note: string | null;
  reference: string | null;
  channel: string;
  locationName: string | null;
  userName: string | null;
  at: string;
};

export type StoreCredit = StoreCreditListItem & {
  storedStatus: string;
  note: string | null;
  issuedLocationName: string | null;
  createdByName: string | null;
  customerAvailable: number;
  activities: StoreCreditActivity[];
};

export type StoreCreditSummary = { available: number; issued: number; redeemed: number; recoveryDue: number; customers: number };

export type StoreCreditFilter = ListFilter & { status: string; customerId?: string };

export type StoreCreditIssue = {
  customerId: string;
  amount: number;
  reason: string;
  reference: string | null;
  note: string | null;
  expiryMonths: number;
  locationId: string | null;
};

function creditQuery(filter: StoreCreditFilter) {
  const query = new URLSearchParams(listQuery(filter));
  if (filter.status) {
    query.set("status", filter.status);
  }
  if (filter.customerId) {
    query.set("customerId", filter.customerId);
  }
  return query;
}

const credit = (request: Promise<{ data: StoreCredit }>) => request.then((response) => response.data);

export function listStoreCredits(filter: StoreCreditFilter) {
  return API.get<PagedResult<StoreCreditListItem>>(`/store-credit?${creditQuery(filter)}`).then((response) => response.data);
}

export function exportStoreCredits(filter: StoreCreditFilter) {
  const query = creditQuery({ ...filter, page: 1, pageSize: 10 });
  query.delete("page");
  query.delete("pageSize");
  return downloadFile(`/store-credit/export?${query}`, "store-credit.xlsx");
}

export function getStoreCreditSummary() {
  return API.get<StoreCreditSummary>("/store-credit/summary").then((response) => response.data);
}

export function getStoreCredit(id: string) {
  return credit(API.get<StoreCredit>(`/store-credit/${id}`));
}

export function issueStoreCredit(request: StoreCreditIssue) {
  return credit(API.post<StoreCredit>("/store-credit", request));
}

export function adjustStoreCredit(id: string, request: { direction: string; amount: number; reason: string; note: string | null }) {
  return credit(API.post<StoreCredit>(`/store-credit/${id}/adjust`, request));
}

export function changeStoreCreditExpiry(id: string, request: { expiresOn: string | null; reason: string }) {
  return credit(API.post<StoreCredit>(`/store-credit/${id}/expiry`, request));
}

export function cancelStoreCredit(id: string, reason: string) {
  return credit(API.post<StoreCredit>(`/store-credit/${id}/cancel`, { reason }));
}
