import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";
import type { NamedOption } from "./formDataApi";
import type { DocumentEvent } from "./listApi";

export type StaffFilter = ListFilter & {
  isActive?: string;
};

export type StaffListItem = {
  id: string;
  displayName: string;
  username: string;
  code: string | null;
  email: string;
  phone: string | null;
  roleId: string;
  roleName: string;
  allLocations: boolean;
  isActive: boolean;
  isOwner: boolean;
};

export type StaffRecord = {
  id: string;
  userId: string;
  displayName: string;
  username: string;
  code: string | null;
  email: string;
  phone: string | null;
  roleId: string;
  roleName: string;
  allLocations: boolean;
  locationIds: string[];
  locations: NamedOption[];
  isActive: boolean;
  isOwner: boolean;
  createdAt: string;
  updatedAt: string | null;
  events: DocumentEvent[];
};

export type StaffSave = {
  displayName: string;
  username: string;
  code: string | null;
  phone: string | null;
  email: string;
  password?: string | null;
  confirmPassword?: string | null;
  invite?: boolean;
  roleId: string;
  allLocations: boolean;
  locationIds: string[];
  isActive: boolean;
};

export function listStaff(filter: StaffFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.isActive) {
    params.set("isActive", filter.isActive);
  }
  return API.get<PagedResult<StaffListItem>>(`/staff?${params}`).then((response) => response.data);
}

export function getStaff(id: string) {
  return API.get<StaffRecord>(`/staff/${id}`).then((response) => response.data);
}

export function createStaff(request: StaffSave) {
  return API.post<StaffRecord>("/staff", request).then((response) => response.data);
}

export function updateStaff(id: string, request: StaffSave) {
  return API.put<StaffRecord>(`/staff/${id}`, request).then((response) => response.data);
}

export function deleteStaff(id: string) {
  return API.delete(`/staff/${id}`).then((response) => response.data);
}
