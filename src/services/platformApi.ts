import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type PlatformOption = { value: string; label: string };

export type PlatformSummary = {
  businesses: number;
  active: number;
  suspended: number;
  newLast30Days: number;
  people: number;
  superAdmins: number;
  statuses: PlatformOption[];
  actions: PlatformOption[];
  activityResults: PlatformOption[];
  industries: PlatformOption[];
  countries: PlatformOption[];
};

export type PlatformBusinessListItem = {
  id: string;
  name: string;
  tradingName: string | null;
  ownerName: string;
  ownerEmail: string;
  industryName: string;
  countryName: string;
  status: string;
  statusLabel: string;
  locationCount: number;
  staffCount: number;
  productCount: number;
  createdAt: string;
};

export type PlatformAudit = {
  id: string;
  action: string;
  actionLabel: string;
  userId: string;
  userName: string;
  userEmail: string;
  businessId: string | null;
  businessName: string | null;
  targetUserId: string | null;
  targetName: string | null;
  detail: string | null;
  createdAt: string;
};

export type PlatformBusiness = PlatformBusinessListItem & {
  businessNumber: string;
  phone: string;
  ownerUserId: string;
  statusReason: string | null;
  statusChangedAt: string | null;
  statusChangedByName: string | null;
  locations: { id: string; name: string; suburb: string; state: string; isPrimary: boolean; isActive: boolean }[];
  staff: { userId: string; name: string; email: string; roleName: string; allLocations: boolean; isActive: boolean; isOwner: boolean }[];
  audit: PlatformAudit[];
};

export type PlatformBusinessFilter = ListFilter & { status?: string; industryId?: string; countryId?: string };
export type PlatformAuditFilter = ListFilter & { businessId?: string; userId?: string; action?: string; dateFrom?: string; dateTo?: string };

function withFilters(filter: ListFilter, extra: Record<string, string | undefined>) {
  const params = new URLSearchParams(listQuery(filter));
  Object.entries(extra).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });
  return params.toString();
}

export function getPlatformSummary() {
  return API.get<PlatformSummary>("/platform/business/summary").then((response) => response.data);
}

export function listPlatformBusinesses(filter: PlatformBusinessFilter) {
  const query = withFilters(filter, { status: filter.status, industryId: filter.industryId, countryId: filter.countryId });
  return API.get<PagedResult<PlatformBusinessListItem>>(`/platform/business?${query}`).then((response) => response.data);
}

export function getPlatformBusiness(id: string) {
  return API.get<PlatformBusiness>(`/platform/business/${id}`).then((response) => response.data);
}

export function suspendPlatformBusiness(id: string, reason: string | null) {
  return API.post<PlatformBusiness>(`/platform/business/${id}/suspend`, { reason }).then((response) => response.data);
}

export function reactivatePlatformBusiness(id: string) {
  return API.post<PlatformBusiness>(`/platform/business/${id}/reactivate`).then((response) => response.data);
}

export function listPlatformAudit(filter: PlatformAuditFilter) {
  const query = withFilters(filter, { businessId: filter.businessId, userId: filter.userId, action: filter.action, dateFrom: filter.dateFrom, dateTo: filter.dateTo });
  return API.get<PagedResult<PlatformAudit>>(`/platform/audit?${query}`).then((response) => response.data);
}

export type PlatformActivityListItem = {
  id: string;
  createdAt: string;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  isSuperAdmin: boolean;
  businessId: string | null;
  businessName: string | null;
  method: string;
  path: string;
  area: string;
  action: string;
  recordId: string | null;
  statusCode: number;
  result: string;
  resultLabel: string;
  message: string | null;
  durationMs: number;
  changeCount: number;
};

export type PlatformActivityChange = {
  table: string;
  tableLabel: string;
  recordId: string | null;
  recordLabel: string | null;
  operation: string;
  operationLabel: string;
  fields: { field: string; label: string; before: string | null; after: string | null }[];
};

export type PlatformActivity = PlatformActivityListItem & {
  route: string | null;
  ipAddress: string | null;
  device: string | null;
  payload: string | null;
  skippedChanges: number;
  changes: PlatformActivityChange[];
};

export type PlatformActivityFilter = ListFilter & { businessId?: string; userId?: string; recordId?: string; method?: string; result?: string; dateFrom?: string; dateTo?: string };

export function listPlatformActivity(filter: PlatformActivityFilter) {
  const query = withFilters(filter, {
    businessId: filter.businessId,
    userId: filter.userId,
    recordId: filter.recordId,
    method: filter.method,
    result: filter.result,
    dateFrom: filter.dateFrom,
    dateTo: filter.dateTo,
  });
  return API.get<PagedResult<PlatformActivityListItem>>(`/platform/activity?${query}`).then((response) => response.data);
}

export function getPlatformActivity(id: string) {
  return API.get<PlatformActivity>(`/platform/activity/${id}`).then((response) => response.data);
}
