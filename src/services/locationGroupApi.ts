import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type LocationGroupFilter = ListFilter & {
  kind?: string;
};

export type LocationGroupListItem = {
  id: string;
  name: string;
  kind: string;
  kindLabel: string;
  description: string | null;
  locationCount: number;
  priceBookName: string | null;
};

export type LocationGroup = {
  id: string;
  name: string;
  kind: string;
  description: string | null;
  locationIds: string[];
  priceBookId: string | null;
};

export type LocationGroupSave = {
  name: string;
  kind: string;
  description: string | null;
  locationIds: string[];
};

export function listLocationGroups(filter: LocationGroupFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.kind) {
    params.set("kind", filter.kind);
  }
  return API.get<PagedResult<LocationGroupListItem>>(`/location-group?${params}`).then((response) => response.data);
}

export function getLocationGroup(id: string) {
  return API.get<LocationGroup>(`/location-group/${id}`).then((response) => response.data);
}

export function createLocationGroup(request: LocationGroupSave) {
  return API.post<LocationGroup>("/location-group", request).then((response) => response.data);
}

export function updateLocationGroup(id: string, request: LocationGroupSave) {
  return API.put<LocationGroup>(`/location-group/${id}`, request).then((response) => response.data);
}

export function deleteLocationGroup(id: string) {
  return API.delete(`/location-group/${id}`).then((response) => response.data);
}
