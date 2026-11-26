import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type FranchiseeFilter = ListFilter & {
  status?: string;
};

export type FranchiseeListItem = {
  id: string;
  companyId: string;
  legalName: string;
  tradingName: string | null;
  businessNumber: string | null;
  territory: string | null;
  status: string;
  statusLabel: string;
  agreementEnd: string | null;
  locationCount: number;
};

export type FranchiseeCompliance = {
  item: string;
  label: string;
  expires: boolean;
  optional: boolean;
  completedOn: string | null;
  expiresOn: string | null;
  reference: string | null;
  state: "done" | "missing" | "expires_soon" | "expired";
};

export type FranchiseeComplianceSave = {
  item: string;
  completedOn: string | null;
  expiresOn: string | null;
  reference: string | null;
};

type FranchiseeFields = {
  legalName: string;
  tradingName: string | null;
  businessNumber: string | null;
  gstRegistered: boolean;
  address: string | null;
  phone: string | null;
  email: string | null;
  contactName: string | null;
  territory: string | null;
  agreementStart: string | null;
  agreementEnd: string | null;
  renewalOption: string | null;
  royaltyPercent: number;
  levyPercent: number;
  monthlyFeeExTax: number;
  creditLimit: number | null;
  priceBandPercent: number;
  allowLocalPricing: boolean;
  allowLocalRange: boolean;
  supplyModel: string;
  status: string;
  statusReason: string | null;
};

export type Franchisee = FranchiseeFields & {
  id: string;
  companyId: string;
  invoiceCode: string;
  compliance: FranchiseeCompliance[];
  locations: { id: string; name: string }[];
};

export type FranchiseeSave = FranchiseeFields & {
  invoiceCode: string | null;
  compliance: FranchiseeComplianceSave[];
};

export function listFranchisees(filter: FranchiseeFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.status) {
    params.set("status", filter.status);
  }
  return API.get<PagedResult<FranchiseeListItem>>(`/franchisee?${params}`).then((response) => response.data);
}

export function getFranchisee(id: string) {
  return API.get<Franchisee>(`/franchisee/${id}`).then((response) => response.data);
}

export function createFranchisee(request: FranchiseeSave) {
  return API.post<Franchisee>("/franchisee", request).then((response) => response.data);
}

export function updateFranchisee(id: string, request: FranchiseeSave) {
  return API.put<Franchisee>(`/franchisee/${id}`, request).then((response) => response.data);
}

export function deleteFranchisee(id: string) {
  return API.delete(`/franchisee/${id}`).then((response) => response.data);
}
