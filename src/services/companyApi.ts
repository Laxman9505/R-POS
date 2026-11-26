import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type CompanyFilter = ListFilter & {
  kind?: string;
  isActive?: string;
};

export type Company = {
  id: string;
  legalName: string;
  tradingName: string | null;
  businessNumber: string | null;
  kind: "trading" | "franchisee";
  kindLabel: string;
  invoiceCode: string;
  gstRegistered: boolean;
  address: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
  locationCount: number;
  franchiseeId: string | null;
};

export type CompanySave = {
  legalName: string;
  tradingName: string | null;
  businessNumber: string | null;
  invoiceCode: string | null;
  gstRegistered: boolean;
  address: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
};

export function listCompanies(filter: CompanyFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.kind) {
    params.set("kind", filter.kind);
  }
  if (filter.isActive) {
    params.set("isActive", filter.isActive);
  }
  return API.get<PagedResult<Company>>(`/company?${params}`).then((response) => response.data);
}

export function getCompany(id: string) {
  return API.get<Company>(`/company/${id}`).then((response) => response.data);
}

export function createCompany(request: CompanySave) {
  return API.post<Company>("/company", request).then((response) => response.data);
}

export function updateCompany(id: string, request: CompanySave) {
  return API.put<Company>(`/company/${id}`, request).then((response) => response.data);
}

export function deleteCompany(id: string) {
  return API.delete(`/company/${id}`).then((response) => response.data);
}
