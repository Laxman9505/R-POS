import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";
import type { DocumentEvent } from "./listApi";

export type RoleFilter = ListFilter & {
  isActive?: string;
};

export type RoleListItem = {
  id: string;
  name: string;
  code: string | null;
  isSystem: boolean;
  isLocked: boolean;
  isActive: boolean;
  sortOrder: number;
  staffCount: number;
};

export type RoleRecord = RoleListItem & {
  permissionIds: string[];
  events: DocumentEvent[];
};

export type RoleSave = {
  name: string;
  code: string | null;
  isActive: boolean;
  permissionIds: string[];
};

export function listRoles(filter: RoleFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.isActive) {
    params.set("isActive", filter.isActive);
  }
  return API.get<PagedResult<RoleListItem>>(`/role?${params}`).then((response) => response.data);
}

export function getRole(id: string) {
  return API.get<RoleRecord>(`/role/${id}`).then((response) => response.data);
}

export function createRole(request: RoleSave) {
  return API.post<RoleRecord>("/role", request).then((response) => response.data);
}

export function updateRole(id: string, request: RoleSave) {
  return API.put<RoleRecord>(`/role/${id}`, request).then((response) => response.data);
}

export function deleteRole(id: string) {
  return API.delete(`/role/${id}`).then((response) => response.data);
}
