import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type LocationFilter = ListFilter & {
  isActive?: string;
};

export type LocationRecord = {
  id: string;
  name: string;
  code: string | null;
  email: string | null;
  phone: string;
  street: string;
  suburb: string;
  state: string;
  postcode: string;
  countryId: string;
  countryName: string | null;
  timeZone: string | null;
  companyId: string | null;
  companyName: string | null;
  ownership: "company" | "franchise";
  type: "store" | "online" | "warehouse";
  isPrimary: boolean;
  isActive: boolean;
};

export type LocationSave = {
  name: string;
  code: string | null;
  email: string | null;
  phone: string;
  street: string;
  suburb: string;
  state: string;
  postcode: string;
  countryId: string;
  timeZone: string;
  ownership: string;
  type: string;
  companyId: string | null;
  newCompanyLegalName: string | null;
  newCompanyBusinessNumber: string | null;
  isPrimary: boolean;
  isActive: boolean;
};

export function listLocations(filter: LocationFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.isActive) {
    params.set("isActive", filter.isActive);
  }
  return API.get<PagedResult<LocationRecord>>(`/location?${params}`).then((response) => response.data);
}

export function getLocation(id: string) {
  return API.get<LocationRecord>(`/location/${id}`).then((response) => response.data);
}

export function createLocation(request: LocationSave) {
  return API.post<LocationRecord>("/location", request).then((response) => response.data);
}

export function updateLocation(id: string, request: LocationSave) {
  return API.put<LocationRecord>(`/location/${id}`, request).then((response) => response.data);
}

export function deleteLocation(id: string) {
  return API.delete(`/location/${id}`).then((response) => response.data);
}
